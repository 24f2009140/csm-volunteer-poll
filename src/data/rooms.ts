export interface RoomOption {
  number: number;
  label: string;
  title: string;
  isTba: boolean;
  isTeam: boolean;
  image: string;
}

/** Top row: 3 fest team options shown above the 8 rooms (stored as 9, 10, 11 in DB) */
export const TEAM_OPTIONS: RoomOption[] = [
  {
    number: 9,
    label: 'Team',
    title: 'Dance',
    isTba: false,
    isTeam: true,
    image: '/rooms/dance.jpg',
  },
  {
    number: 10,
    label: 'Team',
    title: 'Tech',
    isTba: false,
    isTeam: true,
    image: '/rooms/tech.jpg',
  },
  {
    number: 11,
    label: 'Team',
    title: 'Crafts',
    isTba: false,
    isTeam: true,
    image: '/rooms/crafts.jpg',
  },
];

/** Main grid: 8 room options (stored as 1–8 in DB) */
export const ROOMS: RoomOption[] = [
  {
    number: 1,
    label: 'Room 1',
    title: 'Theater Room',
    isTba: false,
    isTeam: false,
    image: '/rooms/theater.jpg',
  },
  {
    number: 2,
    label: 'Room 2',
    title: 'VR Room',
    isTba: false,
    isTeam: false,
    image: '/rooms/vr.jpg',
  },
  {
    number: 3,
    label: 'Room 3',
    title: 'Blindfold Bash',
    isTba: false,
    isTeam: false,
    image: '/rooms/blindfold.jpg',
  },
  {
    number: 4,
    label: 'Room 4',
    title: 'PS5 Gaming Room',
    isTba: false,
    isTeam: false,
    image: '/rooms/ps5.jpg',
  },
  {
    number: 5,
    label: 'Room 5',
    title: 'Hoverboard',
    isTba: false,
    isTeam: false,
    image: '/rooms/hoverboard.jpg',
  },
  {
    number: 6,
    label: 'Room 6',
    title: 'TBA',
    isTba: true,
    isTeam: false,
    image: '/rooms/tba.jpg',
  },
  {
    number: 7,
    label: 'Room 7',
    title: 'TBA',
    isTba: true,
    isTeam: false,
    image: '/rooms/tba.jpg',
  },
  {
    number: 8,
    label: 'Room 8',
    title: 'TBA',
    isTba: true,
    isTeam: false,
    image: '/rooms/tba.jpg',
  },
];

export const ALL_OPTIONS: RoomOption[] = [...TEAM_OPTIONS, ...ROOMS];

export function getRoomDisplayName(roomNumber: number): string {
  const option = ALL_OPTIONS.find((r) => r.number === roomNumber);
  if (!option) return `Room ${roomNumber}`;
  if (option.isTeam) return option.title;
  return `${option.label} (${option.title})`;
}
