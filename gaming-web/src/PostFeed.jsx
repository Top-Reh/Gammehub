import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, errorMessage, mediaUrl } from './api';
import { useAuth } from './auth/useAuth';
import Avatar from './Avatar';
import useFetch from './useFetch';
import SectionStatus from './SectionStatus';

const HeartIcon = ({ filled, onClick, label }) => (
    <button type='button' onClick={onClick} aria-label={label} aria-pressed={filled} className='cursor-pointer'>
        <svg xmlns="http://www.w3.org/2000/svg" fill={filled ? '#ef4444' : 'none'} viewBox="0 0 24 24" strokeWidth={1.5} stroke={filled ? '#ef4444' : 'currentColor'} className="size-7">
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z" />
        </svg>
    </button>
);

const BookmarkIcon = ({ filled, onClick, label }) => (
    <button type='button' onClick={onClick} aria-label={label} aria-pressed={filled} className='cursor-pointer'>
        <svg xmlns="http://www.w3.org/2000/svg" fill={filled ? 'currentColor' : 'none'} viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-6">
            <path strokeLinecap="round" strokeLinejoin="round" d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0 1 11.186 0Z" />
        </svg>
    </button>
);

// Big image on the left, up to two more stacked on the right; adapts to 0–4 images.
const PostImages = ({ images, alt }) => {
    if (images.length === 0) return null;
    const [first, ...rest] = images.map(mediaUrl);
    const side = rest.slice(0, 2);
    return (
        <div className='flex gap-3 w-2/3'>
            <img className={`${side.length ? 'w-2/3' : 'w-full'} h-72 object-cover rounded-xs`} src={first} alt={alt} />
            {side.length > 0 && (
                <div className='flex flex-col gap-3 w-1/3'>
                    {side.map((src) => (
                        <img key={src} className={`w-full ${side.length === 1 ? 'h-72' : 'h-[138px]'} object-cover rounded-xs`} src={src} alt={alt} />
                    ))}
                </div>
            )}
        </div>
    );
};

const PostItem = ({ post, onChange, requireLogin }) => {
    const [comment, setComment] = useState('');
    const [sending, setSending] = useState(false);
    const [error, setError] = useState('');

    const handleLike = async () => {
        if (!requireLogin()) return;
        try {
            onChange((await api.post(`/posts/${post._id}/like`)).data);
        } catch (err) {
            setError(errorMessage(err));
        }
    };

    const handleSave = async () => {
        if (!requireLogin()) return;
        try {
            const { saved } = (await api.post(`/posts/${post._id}/save`)).data;
            onChange({ ...post, savedByMe: saved });
        } catch (err) {
            setError(errorMessage(err));
        }
    };

    const handleComment = async (e) => {
        e.preventDefault();
        if (!requireLogin() || !comment.trim()) return;
        setSending(true);
        setError('');
        try {
            onChange((await api.post(`/posts/${post._id}/comments`, { comment })).data);
            setComment('');
        } catch (err) {
            setError(errorMessage(err));
        } finally {
            setSending(false);
        }
    };

    return (
        <div className='flex flex-col gap-5 w-full'>
            <div className='flex items-center gap-5'>
                <Avatar src={post.thumbnail} name={post.username} className='w-9 h-9 rounded-full text-sm' />
                <div>
                    <h2 className='text-[15px] font-semibold'>{post.username}</h2>
                    <p className='text-[13px] font-light'>{new Date(post.postedTime).toLocaleDateString()}</p>
                </div>
            </div>
            <div>
                <p className='font-semibold'>{post.caption}</p>
                {post.body && <p className='mt-1 whitespace-pre-line text-sm text-gray-300'>{post.body}</p>}
            </div>
            <div className='flex gap-10 items-stretch'>
                <PostImages images={post.images ?? []} alt={post.caption || post.username} />
                <span className='w-[1px] bg-white'></span>
                <div className={`bg-gray-800 rounded-md ${post.images?.length ? 'w-1/3' : 'w-full'} p-5 flex flex-col gap-5`}>
                    <h2 className='text-[15px] font-semibold'>Comments ({post.comments.length})</h2>
                    <div className='flex flex-col gap-5 h-40 overflow-y-auto hide-scrollbar'>
                        {post.comments.length === 0 && <p className='text-sm text-gray-400'>No comments yet. Be the first!</p>}
                        {post.comments.map((c) => (
                            <div key={c._id} className='flex items-center gap-4'>
                                <Avatar src={c.thumbnail} name={c.username} className='w-7 h-7 rounded-full text-xs' />
                                <div className='flex flex-col gap-1'>
                                    <h2 className='text-white text-[9px] font-medium'>{c.username}</h2>
                                    <div className='flex items-center gap-1 bg-white rounded-md rounded-tl-none px-2 py-1 w-max max-w-full relative'>
                                        <span className='commentstyletip'></span>
                                        <p className='text-[13px] text-black font-medium break-words'>{c.comment}</p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                    <form onSubmit={handleComment} className='flex items-center gap-3'>
                        <input
                            className='w-full bg-gray-700 rounded-md px-3 py-2 text-sm focus:outline-none'
                            placeholder='Add a comment...'
                            value={comment}
                            maxLength={500}
                            onChange={(e) => setComment(e.target.value)}
                            onFocus={requireLogin}
                        />
                        <button type='submit' disabled={sending || !comment.trim()} aria-label='Send comment' className='cursor-pointer disabled:opacity-40'>
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="size-7">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M6 12 3.269 3.125A59.769 59.769 0 0 1 21.485 12 59.768 59.768 0 0 1 3.27 20.875L5.999 12Zm0 0h7.5" />
                            </svg>
                        </button>
                    </form>
                </div>
            </div>

            <div className='flex items-center gap-5'>
                <div className='flex items-center gap-2'>
                    <HeartIcon filled={post.likedByMe} onClick={handleLike} label={post.likedByMe ? 'Unlike' : 'Like'} />
                    <p className='text-[13px] font-semibold'>{post.likes}</p>
                </div>
                <BookmarkIcon filled={post.savedByMe} onClick={handleSave} label={post.savedByMe ? 'Remove from saved' : 'Save post'} />
                {error && <p role='alert' className='text-sm text-red-300'>{error}</p>}
            </div>
        </div>
    );
};

// Home page feed of all posts.
const PostFeed = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    // Reload when the user logs in or out so likedByMe/savedByMe are right.
    const { data: posts, loading, error, reload, setData: setPosts } = useFetch('/posts', { reloadKey: user?._id ?? null });

    const requireLogin = () => {
        if (user) return true;
        navigate('/login', { state: { from: '/' } });
        return false;
    };

    const replacePost = (updated) => setPosts((list) => list.map((p) => (p._id === updated._id ? updated : p)));

    return (
        <div className='flex flex-col gap-20 w-full'>
            <SectionStatus
                loading={loading}
                error={error}
                isEmpty={posts.length === 0}
                emptyText='No posts yet.'
                loadingText='Loading posts…'
                onRetry={reload}
            />
            {posts.map((post) => (
                <PostItem key={post._id} post={post} onChange={replacePost} requireLogin={requireLogin} />
            ))}
        </div>
    );
};

export default PostFeed;
