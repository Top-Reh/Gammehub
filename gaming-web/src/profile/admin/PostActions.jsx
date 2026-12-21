import { PencilIcon, TrashIcon } from '../../ui/Icons';

// Edit and delete buttons on a post tile.
export default function PostActions({ post, onEdit, onDelete }) {
  return (
    <>
      <button type="button" onClick={() => onEdit(post)} className="rounded-lg p-1.5 hover:bg-surface-2 hover:text-ink" aria-label={`Edit ${post.caption}`} title="Edit post">
        <PencilIcon className="size-4" />
      </button>
      <button type="button" onClick={() => onDelete(post)} className="rounded-lg p-1.5 hover:bg-surface-2 hover:text-danger" aria-label="Delete post" title="Delete post">
        <TrashIcon className="size-4" />
      </button>
    </>
  );
}
