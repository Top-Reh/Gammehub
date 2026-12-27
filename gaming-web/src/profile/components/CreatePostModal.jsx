import { useState } from 'react';
import { api, errorMessage } from '../../api';
import { MAIN_GAME } from '../../games';
import GameSelect from '../../gamehub/GameSelect';
import { ImageListPicker } from '../../ui/ImagePicker';
import Modal from '../../ui/Modal';

const MAX_IMAGES = 4;

// Write a new post, or edit one when `post` is given.
// `onSaved(post)` receives the post as the server returns it. It is posted by the chosen game's account;
// `game` is the one chosen at first.
export default function CreatePostModal({ open, post, game = MAIN_GAME, onClose, onSaved }) {
  if (!open) return null;
  return <PostForm key={post?._id ?? 'new'} post={post} game={game} onClose={onClose} onSaved={onSaved} />;
}

function PostForm({ post, game, onClose, onSaved }) {
  const editing = Boolean(post);
  const [form, setForm] = useState({ caption: post?.caption ?? '', body: post?.body ?? '', game: post?.game || game });
  const [images, setImages] = useState(post?.images ?? []);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const set = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.caption.trim()) {
      setError('Please add a title.');
      return;
    }
    const body = new FormData();
    for (const [key, value] of Object.entries(form)) body.append(key, value);
    if (editing) body.append('keepImages', JSON.stringify(images.filter((i) => typeof i === 'string')));
    images.forEach((i) => i.file && body.append('images', i.file));

    setSubmitting(true);
    setError('');
    try {
      const { data } = editing ? await api.patch(`/posts/${post._id}`, body) : await api.post('/posts', body);
      onSaved?.(data);
      onClose();
    } catch (err) {
      setError(errorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <Modal
      as="form"
      onSubmit={handleSubmit}
      noValidate
      title={editing ? 'Edit post' : 'New post'}
      onClose={onClose}
      error={error}
      footer={
        <>
          <button type="button" onClick={onClose} className="btn btn-ghost">Cancel</button>
          <button type="submit" disabled={submitting} className="btn btn-primary">
            {submitting ? 'Saving…' : editing ? 'Save changes' : 'Publish'}
          </button>
        </>
      }
    >
      <div>
        <label className="label" htmlFor="post-caption">Title</label>
        <input id="post-caption" value={form.caption} onChange={set('caption')} placeholder="Title" maxLength={200} className="input" />
      </div>
      <GameSelect name="post-game" value={form.game} onChange={(g) => setForm((prev) => ({ ...prev, game: g }))} />
      <div>
        <label className="label" htmlFor="post-body">Text</label>
        <textarea
          id="post-body"
          value={form.body}
          onChange={set('body')}
          placeholder="What's happening with the team?"
          rows={4}
          maxLength={2000}
          className="input resize-none"
        />
      </div>
      <ImageListPicker id="post-images" label="Images" value={images} onChange={setImages} max={MAX_IMAGES} />
    </Modal>
  );
}
