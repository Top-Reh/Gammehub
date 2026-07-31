import { useEffect, useState } from 'react';
import AdminProfile from './AdminProfile';
import UserProfile from './UserProfile';
import { useLocation } from 'react-router-dom';

export default function Profile() {
  const location = useLocation();
  const data = location.state || {};
  const [view, setView] = useState('user');

  const userType = data.usertype || 'user'; // Default to 'user' if usertype is not provided

  if (userType === 'admin') {
    setView('admin');
  }

  useEffect(() => {
    console.log('data in Profile component:', data);
  }, [data]);

  return (
    <div>
      <div className="flex justify-center gap-2 bg-[#0B0E14] py-3">
        <button
          onClick={() => setView('admin')}
          className={`rounded-md px-3 py-1.5 text-xs font-mono uppercase ${
            view === 'admin' ? 'bg-[#FF4F1F] text-[#0B0E14]' : 'text-[#6B7480]'
          }`}
        >
          Admin view
        </button>
        <button
          onClick={() => setView('user')}
          className={`rounded-md px-3 py-1.5 text-xs font-mono uppercase ${
            view === 'user' ? 'bg-[#36E2C6] text-[#0B0E14]' : 'text-[#6B7480]'
          }`}
        >
          User view
        </button>
      </div>
      {view === 'admin' ? <AdminProfile /> : <UserProfile data={data} />}
    </div>
  );
}
