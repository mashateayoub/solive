import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { JwtPayload, PaginatedResponse, Role, UserProfile } from '@solive/shared';
import { hash } from 'bcryptjs';
import { CreateUserDto, ListUsersQueryDto, UpdateUserDto } from './dto';
import { UsersRepository } from './users.repository';

const HASH_ROUNDS = 10;
const EMAIL_TAKEN = 'Cette adresse e-mail est déjà utilisée';
const HAS_HISTORY =
  'Impossible de supprimer cet utilisateur : il est auteur de rapports ou de non-conformités';
const NOT_FOUND = 'Utilisateur introuvable';
const LAST_ADMIN = 'Impossible de retirer le dernier administrateur';

const keepAnAdmin = (id: string) => (adminIds: string[]) => {
  if (adminIds.length === 1 && adminIds[0] === id) throw new ConflictException(LAST_ADMIN);
};

@Injectable()
export class UsersService {
  constructor(private readonly repository: UsersRepository) {}

  /** Anyone but an admin may only list the chefs, to assign one to a site. */
  async findAll(
    query: ListUsersQueryDto,
    requester: JwtPayload,
  ): Promise<PaginatedResponse<UserProfile>> {
    const { page, limit } = query;
    let { role } = query;
    if (requester.role !== Role.ADMIN) {
      if (role !== undefined && role !== Role.CHEF_CHANTIER) {
        throw new ForbiddenException('Seuls les chefs de chantier peuvent être consultés');
      }
      role = Role.CHEF_CHANTIER;
    }
    const { items, total } = await this.repository.findMany({
      skip: (page - 1) * limit,
      take: limit,
      role,
    });
    return { items, total, page, limit };
  }

  async findOne(id: string): Promise<UserProfile> {
    const user = await this.repository.findById(id);
    if (!user) throw new NotFoundException(NOT_FOUND);
    return user;
  }

  async create({ password, ...dto }: CreateUserDto): Promise<UserProfile> {
    const email = dto.email.toLowerCase();
    await this.assertEmailFree(email);
    const passwordHash = await hash(password, HASH_ROUNDS);
    return this.translateErrors(() =>
      this.repository.create({ ...dto, email, passwordHash }),
    );
  }

  async update(id: string, { password, email, ...dto }: UpdateUserDto): Promise<UserProfile> {
    await this.findOne(id);
    const normalized = email?.toLowerCase();
    if (normalized !== undefined) await this.assertEmailFree(normalized, id);
    const passwordHash = password === undefined ? undefined : await hash(password, HASH_ROUNDS);
    return this.translateErrors(() =>
      this.repository.update(
        id,
        {
          ...dto,
          ...(normalized !== undefined && { email: normalized }),
          ...(passwordHash !== undefined && { passwordHash }),
        },
        dto.role !== undefined && dto.role !== Role.ADMIN ? keepAnAdmin(id) : undefined,
      ),
    );
  }

  async remove(id: string): Promise<{ id: string }> {
    await this.findOne(id);
    if ((await this.repository.countAuthoredRecords(id)) > 0) {
      throw new ConflictException(HAS_HISTORY);
    }
    await this.translateErrors(() => this.repository.delete(id, keepAnAdmin(id)));
    return { id };
  }

  private async assertEmailFree(email: string, ownerId?: string): Promise<void> {
    const existing = await this.repository.findCredentialsByEmail(email);
    if (existing && existing.id !== ownerId) throw new ConflictException(EMAIL_TAKEN);
  }

  /** Covers writes that lose a race against the checks above. */
  private async translateErrors<T>(write: () => Promise<T>): Promise<T> {
    try {
      return await write();
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') throw new ConflictException(EMAIL_TAKEN);
        if (error.code === 'P2003') throw new ConflictException(HAS_HISTORY);
        if (error.code === 'P2025') throw new NotFoundException(NOT_FOUND);
      }
      throw error;
    }
  }
}
