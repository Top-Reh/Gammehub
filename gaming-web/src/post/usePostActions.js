import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api, errorMessage } from '../api';
import { useAuth } from '../auth/useAuth';
import { postPath } from '../paths';

// Everything you can do to a post, shared by the feed and the post page.
// `onChange(updatedPost)` receives the post as the server returns it.
export default function usePostActions(post, onChange) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [sending, setSending] = useState(false);

  const requireLogin = () => {
    if (user) return true;
    navigate('/login', { state: { from: location.pathname } });
    return false;
  };

  const run = async (fn) => {
    if (!requireLogin()) return false;
    setError('');
    try {
      await fn();
      return true;
    } catch (err) {
      setError(errorMessage(err));
      return false;
    }
  };

  const toggleLike = () => run(async () => onChange((await api.post(`/posts/${post._id}/like`)).data));

  // Double-tap on the photo only ever likes (never un-likes), like Instagram.
  const likeOnce = () => (post.likedByMe ? Promise.resolve(true) : toggleLike());

  const toggleSave = () =>
    run(async () => {
      const { saved } = (await api.post(`/posts/${post._id}/save`)).data;
      onChange({ ...post, savedByMe: saved });
    });

  const addComment = async (text) => {
    setSending(true);
    const ok = await run(async () => onChange((await api.post(`/posts/${post._id}/comments`, { comment: text })).data));
    setSending(false);
    return ok;
  };

  const deleteComment = (commentId) =>
    run(async () => onChange((await api.delete(`/posts/${post._id}/comments/${commentId}`)).data));

  // Phone share sheet when there is one, otherwise copy the link.
  // Counted only when the share really happened (not when the sheet is dismissed).
  const share = async () => {
    const url = `${window.location.origin}${postPath(post._id)}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: post.caption, url });
      } else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch (err) {
      if (err?.name !== 'AbortError') setError('Could not share this post.');
      return;
    }
    try {
      const { shares } = (await api.post(`/posts/${post._id}/share`)).data;
      onChange({ ...post, shares });
    } catch {
      // The link was shared; a missed count is not worth an error message.
    }
  };

  const canDelete = (comment) => Boolean(user) && (user.usertype === 'admin' || comment.author === user._id);

  return { user, error, copied, sending, requireLogin, toggleLike, likeOnce, toggleSave, addComment, deleteComment, share, canDelete };
}
