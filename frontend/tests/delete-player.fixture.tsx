import { createRoot } from 'react-dom/client';
import DeletePlayerButton from '../src/components/players/DeletePlayerButton';

// Test-only entry point: never imported by the application or production build.
const host = document.createElement('div');
host.id = 'delete-player-test';
document.body.append(host);
createRoot(host).render(
  <DeletePlayerButton
    player={{
      id: '11111111-1111-4111-8111-111111111111',
      name: 'Duplicate Test Player',
      dob: '2000-01-01',
      age: 26,
      photoUrl: '',
      tshirtSize: 40,
      createdAt: new Date('2026-12-24'),
    }}
    onDeleted={(id) => {
      host.dataset.deletedId = id;
    }}
  />,
);
