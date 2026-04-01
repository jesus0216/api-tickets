import { Injectable } from '@nestjs/common';

export type TipoTicket =
  | 'WALMART'
  | 'OXXO'
  | 'SAMS'
  | 'COSTCO'
  | 'GENERIC';

@Injectable()
export class TicketDetectorService {

  detect(text: string): TipoTicket {

    const t = text.toLowerCase();

    if (t.includes('wal mart') || t.includes('walmart'))
      return 'WALMART';

    if (t.includes('oxxo'))
      return 'OXXO';

    if (t.includes("sam's") || t.includes('sams'))
      return 'SAMS';

    if (t.includes('costco'))
      return 'COSTCO';

    return 'GENERIC';
  }
}