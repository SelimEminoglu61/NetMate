import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import LikesDialog from "./LikesDialog";

function Posts({ posts, setPosts }) {
  const [commentsDrafts, setCommentsDrafts] = useState({});
  const [deletingPostId, setDeletingPostId] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const navigate = useNavigate();
  const [postToDelete, setPostToDelete] = useState(null);
  const deleteDialogRef = useRef(null);

  const [postToEdit, setPostToEdit] = useState(null);
  const [editFormData, setEditFormData] = useState({ title: "", content: "" });
  const [editError, setEditError] = useState("");
  const editDialogRef = useRef(null);
  const [isUpdating, setIsUpdating] = useState(false);

  const [likingPostId, setLikingPostId] = useState(null);
  const [likeError, setLikeError] = useState("");
  const [postForLikes, setPostForLikes] = useState(null);

  const openEditDialog = (post) => {
    if (deletingPostId !== null || isUpdating) {
      return;
    }

    setEditError("");
    setPostToEdit(post);
    setEditFormData({ title: post.title, content: post.content });
    editDialogRef.current.showModal();
  };

  const closeEditDialog = () => {
    if (deletingPostId !== null || isUpdating) return;
    editDialogRef.current.close();
    setPostToEdit(null);
    setEditError("");
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();

    if (!postToEdit || deletingPostId !== null || isUpdating) {
      return;
    }

    setEditError("");

    if (
      editFormData.title.trim() === "" ||
      editFormData.content.trim() === ""
    ) {
      setEditError("Title and content cannot be empty.");
      return;
    }

    if (editFormData.title.trim().length > 100) {
      setEditError("Title must be at most 100 characters long.");
      return;
    }
    if (editFormData.content.trim().length > 1000) {
      setEditError("Content must be at most 1000 characters long.");
      return;
    }

    const postId = postToEdit.id;

    const payload = {
      title: editFormData.title.trim(),
      content: editFormData.content.trim(),
    };

    const token = sessionStorage.getItem("token");

    if (!token) {
      navigate("/login", { replace: true });
      return;
    }

    setIsUpdating(true);

    try {
      const response = await fetch(
        `http://localhost:5000/api/posts/${postId}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        },
      );

      if (response.status === 401) {
        sessionStorage.removeItem("token");
        navigate("/login", { replace: true });
        return;
      }

      if (!response.ok) {
        const errorData = await response.json();
        setEditError(
          errorData.message || "An error occurred while updating the post.",
        );
        return;
      }

      setPosts((prevPosts) =>
        prevPosts.map((post) =>
          post.id === postId
            ? { ...post, title: payload.title, content: payload.content }
            : post,
        ),
      );

      editDialogRef.current.close();
      setPostToEdit(null);
    } catch {
      setEditError("An error occurred while updating the post.");
    } finally {
      setIsUpdating(false);
    }
  };

  const openDeleteDialog = (post) => {
    if (deletingPostId !== null) {
      return;
    }
    setDeleteError("");
    setPostToDelete(post);
    deleteDialogRef.current.showModal();
  };

  const closeDeleteDialog = () => {
    if (deletingPostId !== null) return;

    deleteDialogRef.current.close();
    setPostToDelete(null);
    setDeleteError("");
  };

  const handleDelete = async (postId) => {
    if (deletingPostId !== null) {
      return;
    }

    const token = sessionStorage.getItem("token");

    if (!token) {
      navigate("/login", { replace: true });
      return;
    }

    setDeleteError("");
    setDeletingPostId(postId);

    try {
      const response = await fetch(
        `http://localhost:5000/api/posts/${postId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (response.status === 401) {
        sessionStorage.removeItem("token");
        navigate("/login", { replace: true });
        return;
      }

      if (!response.ok) {
        const errorData = await response.json();
        setDeleteError(
          errorData.message || "An error occurred while deleting the post.",
        );
        return;
      }

      deleteDialogRef.current.close();
      setPostToDelete(null);

      setPosts((prevPosts) => prevPosts.filter((post) => post.id !== postId));
    } catch {
      setDeleteError("An error occurred while deleting the post.");
    } finally {
      setDeletingPostId(null);
    }
  };

  const handleCommentSubmit = (e, postId) => {
    e.preventDefault();
    const commentContent = commentsDrafts[postId]?.trim();

    if (!commentContent) {
      return;
    }

    setPosts((prevPosts) =>
      prevPosts.map((post) => {
        if (post.id === postId && commentContent) {
          return {
            ...post,
            comments: [
              ...post.comments,
              {
                id: Date.now(),
                user: "Current User",
                content: commentContent,
              },
            ],
          };
        }
        return post;
      }),
    );

    setCommentsDrafts((prevDrafts) => ({
      ...prevDrafts,
      [postId]: "",
    }));
  };

  const handleLikeClick = async (post) => {
    if (likingPostId !== null || isUpdating || deletingPostId !== null) return;

    const token = sessionStorage.getItem("token");

    if (!token) {
      navigate("/login", { replace: true });
      return;
    }

    setLikeError("");
    setLikingPostId(post.id);

    try {
      const response = await fetch(
        `http://localhost:5000/api/posts/${post.id}/like`,
        {
          method: post.liked ? "DELETE" : "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (response.status === 401) {
        sessionStorage.removeItem("token");
        navigate("/login", { replace: true });
        return;
      }

      if (!response.ok) {
        const errorData = await response.json();
        setLikeError(
          errorData.message || "An error occurred while liking the post.",
        );
        return;
      }

      const data = await response.json();

      setPosts((previousPosts) =>
        previousPosts.map((currentPost) =>
          currentPost.id === post.id
            ? {
                ...currentPost,
                liked: data.liked,
                likeNumber: data.likeNumber,
              }
            : currentPost,
        ),
      );
    } catch {
      setLikeError("An error occurred while liking the post.");
    } finally {
      setLikingPostId(null);
    }
  };

  const handleCommentClick = (postId) => {
    setPosts((prevPosts) =>
      prevPosts.map((post) => {
        if (post.id === postId) {
          return {
            ...post,
            showComments: !post.showComments,
          };
        }
        return post;
      }),
    );
  };

  return (
    <div>
      {likeError && <p role="alert">{likeError}</p>}
      {posts.map((post) => (
        <div className="postCard" key={post.id}>
          <div className="postCardHeader">
            <div className="postCardUser">{post.user}</div>
            <div className="postCardDate">
              {post.createdAt &&
                new Date(post.createdAt).toLocaleString("tr-TR")}
            </div>
          </div>
          <h3>{post.title}</h3>
          <div className="postCardContent">{post.content}</div>
          <div className="postCardActions">
            {post.canDelete && (
              <button
                type="button"
                className="deleteButton"
                onClick={() => openDeleteDialog(post)}
                disabled={
                  deletingPostId !== null || isUpdating || likingPostId !== null
                }
              >
                {deletingPostId === post.id ? "Deleting..." : "Delete"}
              </button>
            )}
            {post.canEdit && (
              <button
                type="button"
                className="editButton"
                onClick={() => openEditDialog(post)}
                disabled={
                  deletingPostId !== null || isUpdating || likingPostId !== null
                }
              >
                Düzenle
              </button>
            )}
            <button
              type="button"
              className="likeButton"
              onClick={() => handleLikeClick(post)}
              disabled={
                likingPostId !== null || isUpdating || deletingPostId !== null
              }
              aria-label="Beğen"
              aria-pressed={post.liked}
            >
              <img
                src={post.liked ? "/icons/heartClick.png" : "/icons/heart.png"}
                alt="Like"
                width={25}
              />
            </button>
            <button
              type="button"
              className="likeCountButton"
              onClick={() => setPostForLikes(post)}
              disabled={
                likingPostId !== null || isUpdating || deletingPostId !== null
              }
            >
              {post.likeNumber} Beğeni
            </button>
            <button
              className="commentButton"
              onClick={() => handleCommentClick(post.id)}
            >
              <p>Leave a comment</p>
            </button>
          </div>
          {post.showComments && (
            <form
              onSubmit={(e) => handleCommentSubmit(e, post.id)}
              className="postCardComments"
            >
              <input
                type="text"
                placeholder="Write a comment..."
                value={commentsDrafts[post.id] || ""}
                onChange={(e) =>
                  setCommentsDrafts({
                    ...commentsDrafts,
                    [post.id]: e.target.value,
                  })
                }
              />
              <button type="submit">Send Comment</button>
            </form>
          )}
          {post.showComments && (
            <div className="postCardCommentsList">
              {post.comments.map((comment) => (
                <div className="postCardComment" key={comment.id}>
                  <div className="postCardCommentUser">{comment.user}</div>
                  <div className="postCardCommentContent">
                    {comment.content}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
      <dialog
        ref={deleteDialogRef}
        className="deleteDialog"
        aria-labelledby="delete-dialog-title"
        onCancel={(event) => {
          if (deletingPostId !== null || isUpdating) {
            event.preventDefault();
            return;
          }

          setPostToDelete(null);
          setDeleteError("");
        }}
      >
        <h2 id="delete-dialog-title">Gönderiyi sil?</h2>

        <p>“{postToDelete?.title}” gönderisini silmek istiyor musun?</p>
        <p>Bu işlem geri alınamaz.</p>

        {deleteError && <p role="alert">{deleteError}</p>}

        <div className="deleteDialogActions">
          <button
            type="button"
            onClick={closeDeleteDialog}
            disabled={deletingPostId !== null || isUpdating}
          >
            Vazgeç
          </button>

          <button
            type="button"
            className="confirmDeleteButton"
            onClick={() => {
              if (postToDelete) handleDelete(postToDelete.id);
            }}
            disabled={deletingPostId !== null || isUpdating}
          >
            {deletingPostId !== null ? "Siliniyor..." : "Evet, sil"}
          </button>
        </div>
      </dialog>
      <dialog
        ref={editDialogRef}
        className="editDialog"
        aria-labelledby="edit-dialog-title"
        onCancel={(event) => {
          if (deletingPostId !== null || isUpdating) {
            event.preventDefault();
            return;
          }

          setPostToEdit(null);
          setEditError("");
        }}
      >
        <h2 id="edit-dialog-title">Gönderiyi düzenle</h2>
        <p>Düzenlenen gönderi: {postToEdit?.title}</p>

        <form onSubmit={handleEditSubmit} className="editDialogForm">
          <label htmlFor="edit-post-title">Title:</label>
          <input
            id="edit-post-title"
            name="title"
            type="text"
            placeholder="Title"
            value={editFormData.title}
            disabled={deletingPostId !== null || isUpdating}
            onChange={(e) =>
              setEditFormData({ ...editFormData, title: e.target.value })
            }
          />
          <label htmlFor="edit-post-content">Content:</label>
          <textarea
            id="edit-post-content"
            name="content"
            placeholder="Content"
            value={editFormData.content}
            disabled={deletingPostId !== null || isUpdating}
            onChange={(e) =>
              setEditFormData({ ...editFormData, content: e.target.value })
            }
          />
          {editError && <p role="alert">{editError}</p>}
          <div className="editDialogActions">
            <button
              type="button"
              onClick={closeEditDialog}
              disabled={deletingPostId !== null || isUpdating}
            >
              Vazgeç
            </button>
            <button
              type="submit"
              disabled={deletingPostId !== null || isUpdating}
            >
              {isUpdating ? "Güncelleniyor..." : "Güncelle"}
            </button>
          </div>
        </form>
      </dialog>
      {postForLikes && (
        <LikesDialog
          post={postForLikes}
          onClose={() => setPostForLikes(null)}
        />
      )}
    </div>
  );
}

export default Posts;
