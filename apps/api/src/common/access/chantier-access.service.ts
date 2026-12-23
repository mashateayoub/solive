import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { JwtPayload, Role } from '@solive/shared';
import { ChantierAccessRecord, ChantierAccessRepository } from './chantier-access.repository';

@Injectable()
export class ChantierAccessService {
  constructor(private readonly repository: ChantierAccessRepository) {}

  /** 404 when the site does not exist, 403 when a chef is not assigned to it. */
  async assertAccess(chantierId: string, user: JwtPayload): Promise<ChantierAccessRecord> {
    const chantier = await this.repository.findById(chantierId);
    if (!chantier) throw new NotFoundException('Chantier introuvable');
    if (user.role === Role.CHEF_CHANTIER && chantier.chefId !== user.sub) {
      throw new ForbiddenException("Vous n'êtes pas affecté à ce chantier");
    }
    return chantier;
  }
}
