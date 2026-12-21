import { useCallback, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { api, errorMessage } from '../api';
import { useAuth } from '../auth/useAuth';
import { NotificationList } from '../notifications/NotificationPanel';
import { profilePath } from '../paths';
import SectionStatus from '../SectionStatus';
import { ProfileForm } from '../settings/ProfileSettings';
import { PlusIcon } from '../ui/Icons';
import useFetch from '../useFetch';
import DailyPostSwitch from './admin/DailyPostSwitch';
import PostActions from './admin/PostActions';
import CreatePostModal from './components/CreatePostModal';
import PostCard from './components/PostCard';
import ProfileHeader from './components/ProfileHeader';
import StatStrip from './components/StatStrip';
import Tabs from './components/Tabs';

const PATH = '/admin/official';

// /admin/official — the owner's dashboard for the site's own GamingWeb account.
export default function OfficialProfile() {
  const { user } = useAuth();
  if (!user.owner) return <Navigate to="/admin" replace />;
  return <Dashboard />;
}

function Dashboard() {
  const { data, error, reload, setData } = useFetch(PATH, { initial: null });
  if (!data) {
    return (
      <div className="container-page py-6 sm:py-10">
        {error ? <SectionStatus error={error} onRetry={reload} /> : <div role="status" aria-label="Loading" className="skeleton h-48" />}
      </div>
    );
  }
  return <Account data={data} setData={setData} reload={reload} />;
}

function Account({ data, setData, reload }) {
  const { account } = data;
  const [active, setActive] = useState('Posts');
  const [postModal, setPostModal] = useState(null); // null = closed, 'new', or the post being edited
  const [error, setError] = useState('');
  const posts = useFetch('/posts', { params: { author: account._id } });
  const onRead = useCallback((unread) => setData((d) => ({ ...d, unread })), [setData]);

  const refresh = () => {
    posts.reload();
    reload();
  };
  const deletePost = async (post) => {
    if (!window.confirm(`Delete "${post.caption}"? This cannot be undone.`)) return;
    setError('');
    try {
      await api.delete(`/posts/${post._id}`);
      refresh();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <div className="container-page py-6 sm:py-10">
      <Link to="/admin" className="mb-4 inline-block text-sm text-muted hover:text-brand">← Back to my dashboard</Link>
      <ProfileHeader user={{ ...account, bio: account.userBio, isAdmin: true, official: true }}>
        <button type="button" onClick={() => setPostModal('new')} className="btn btn-primary">
          <PlusIcon className="size-4" /> Post as {account.username}
        </button>
        <Link to={profilePath(account.username)} className="btn btn-ghost">View public profile</Link>
      </ProfileHeader>
      <StatStrip stats={{ followers: data.followers, posts: data.posts, likes: data.likes, comments: data.comments }} />
      {error && <p role="alert" className="mt-4 text-sm text-danger">{error}</p>}

      <Tabs tabs={['Posts', 'Activity', 'Edit profile']} active={active} onChange={setActive} counts={{ Posts: data.posts, Activity: data.unread || null }} />

      {active === 'Posts' && (
        <>
          <DailyPostSwitch />
          <div className="mt-5 space-y-4">
            <SectionStatus loading={posts.loading} loadingText="Loading posts…" error={posts.error} isEmpty={posts.data.length === 0} emptyText="No posts yet." onRetry={posts.reload} />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {posts.data.map((p) => (
                <PostCard key={p._id} post={p} actions={<PostActions post={p} onEdit={setPostModal} onDelete={deletePost} />} />
              ))}
            </div>
          </div>
        </>
      )}
      {active === 'Activity' && <NotificationList path={`${PATH}/notifications`} onRead={onRead} />}
      {active === 'Edit profile' && (
        <div className="mt-5 max-w-2xl">
          <ProfileForm
            user={account}
            path={PATH}
            onSaved={(saved) => { setData((d) => ({ ...d, account: { ...d.account, ...saved } })); posts.reload(); }}
            nameHint="Shown on every post of this account. If you change it, old links to its profile stop working."
          />
        </div>
      )}

      <CreatePostModal official open={postModal !== null} post={postModal === 'new' ? null : postModal} onClose={() => setPostModal(null)} onSaved={refresh} />
    </div>
  );
}
