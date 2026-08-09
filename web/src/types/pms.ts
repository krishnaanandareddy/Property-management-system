export interface Room {
  room_id: string;
  room_number: string;
  floor_number: number;
  room_clean_status: 'CLEAN' | 'DIRTY' | 'INSPECTION' | 'MAINTENANCE' | 'OCCUPIED';
  room_type_id: string;
  room_type_name: string;
  room_type_code: string;
  base_price: string;
}

export interface Reservation {
  reservation_id: string;
  booking_reference: string;
  guest_id: string;
  room_id: string;
  room_type_id: string;
  check_in: string;
  check_out: string;
  reservation_status: 'CONFIRMED' | 'CHECKED_IN' | 'CHECKED_OUT' | 'CANCELLED' | 'NO_SHOW';
  booking_source: 'DIRECT_WEB' | 'WALK_IN' | 'GOOGLE_HOTELS' | 'MAKE_MY_TRIP' | 'AGODA' | 'BOOKING_COM';
  room_rate_per_night: string;
  total_amount: string;
  notes?: string;
  guest_name: string;
  guest_phone: string;
  guest_email?: string;
  guest_city?: string;
}

export interface TapeChartMeta {
  startDate: string;
  endDate: string;
}

export interface TapeChartResponse {
  success: boolean;
  meta: TapeChartMeta;
  rooms: Room[];
  reservations: Reservation[];
}
