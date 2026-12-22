import { Navigate, useParams } from 'react-router-dom';
import { MAIN_GAME } from '../games';
import { teamPath } from '../paths';

// /teams/:name — team links from before there were other games. They were all Mobile Legends teams.
export default function OldTeamPage() {
  const { name } = useParams();
  return <Navigate replace to={teamPath(MAIN_GAME, name)} />;
}
