import { BadRequestException } from '@nestjs/common';

/** A site cannot be planned to end before it starts; same day is allowed. */
export function assertDateRange(dateDebut: Date, dateFinPrevue: Date): void {
  if (dateFinPrevue.getTime() < dateDebut.getTime()) {
    throw new BadRequestException('La date de fin prévue doit être postérieure ou égale à la date de début');
  }
}
