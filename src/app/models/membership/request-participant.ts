import type { Address } from "./address";

/** Pass'Sport check by the staff: only a validated code is deducted from the price. */
export type PassSportStatus = 'pending' | 'validated' | 'refused';

export type RequestParticipant = {
  firstname: string;
  lastname: string;
  email?: string;
  phone?: string;
  birthdate?: string;
  gender?: string;
  address?:Address;
  nationality?: string;
  license_type?: 'hobby' | 'competition';
  lesson_id?: string | number;
  lesson_title?: string;
  comment?: string;
  health_questionnaire?: string | null;
  identity_photo?: string | null;
  medical_certificate?: string | null;
  /** Date written on the medical certificate (YYYY-MM-DD), competition license. */
  medical_certificate_date?: string | null;
  doctor?: string | null;
  tutor1?: {
    firstname: string;
    lastname: string;
    email?: string;
    phone?: string;
  };
  tutor2?: {
    firstname: string;
    lastname: string;
    email?: string;
    phone?: string;
  };
  agree_photo: boolean;
  agree_exit: boolean;
  pass_sport_code?: string | null;
  pass_sport_status?: PassSportStatus | null;
};
