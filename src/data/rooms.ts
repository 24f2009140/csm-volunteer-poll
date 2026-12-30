export interface RoomOption {
  number: number;
  label: string;
  title: string;
  isTba: boolean;
  image: string;
  accent: string;
}

export const ROOMS: RoomOption[] = [
  {
    number: 1,
    label: 'Room 1',
    title: 'Theater Room',
    isTba: false,
    image: '/rooms/theater.jpg',
    accent: 'from-rose-500/30 via-transparent to-transparent',
  },
  {
    number: 2,
    label: 'Room 2',
    title: 'VR Room',
    isTba: false,
    image: '/rooms/vr.jpg',
    accent: 'from-cyan-500/30 via-transparent to-transparent',
  },
  {
    number: 3,
    label: 'Room 3',
    title: 'Blindfold Bash',
    isTba: false,
    image: '/rooms/blindfold.jpg',
    accent: 'from-amber-500/30 via-transparent to-transparent',
  },
  {
    number: 4,
    label: 'Room 4',
    title: 'PS5 Gaming Room',
    isTba: false,
    image: '/rooms/ps5.jpg',
    accent: 'from-indigo-500/30 via-transparent to-transparent',
  },
  {
    number: 5,
    label: 'Room 5',
    title: 'Hoverboard',
    isTba: false,
    image: '/rooms/hoverboard.jpg',
    accent: 'from-emerald-500/30 via-transparent to-transparent',
  },
  {
    number: 6,
    label: 'Room 6',
    title: 'TBA',
    isTba: true,
    image: '/rooms/tba.jpg',
    accent: 'from-white/10 via-transparent to-transparent',
  },
  {
    number: 7,
    label: 'Room 7',
    title: 'TBA',
    isTba: true,
    image: '/rooms/tba.jpg',
    accent: 'from-white/10 via-transparent to-transparent',
  },
  {
    number: 8,
    label: 'Room 8',
    title: 'TBA',
    isTba: true,
    image: '/rooms/tba.jpg',
    accent: 'from-white/10 via-transparent to-transparent',
  },
];

export function getRoomDisplayName(roomNumber: number): string {
  const room = ROOMS.find((r) => r.number === roomNumber);
  if (!room) return `Room ${roomNumber}`;
  return `${room.label} (${room.title})`;
}
