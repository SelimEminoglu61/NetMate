import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router";

function CommentSections({ postId, onCommentCreated, onCommentDeleted }) {
  const navigate = useNavigate();
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [content, setContent] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const [deletingCommentId, setDeletingCommentId] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const [commentToDelete, setCommentToDelete] = useState(null);
  const deleteDialogRef = useRef(null);

  const openDeleteDialog = (comment) => {
    if (deletingCommentId !== null || isSubmitting || loading) return;

    setDeleteError("");
    setCommentToDelete(comment);
    deleteDialogRef.current.showModal();
  };

  const closeDeleteDialog = () => {
    if (deletingCommentId !== null) return;

    deleteDialogRef.current.close();
    setCommentToDelete(null);
    setDeleteError("");
  };

  useEffect(() => {
    const controller = new AbortController();

    const getComments = async () => {
      setLoading(true);
      setError("");

      try {
        const token = sessionStorage.getItem("token");

        if (!token) {
          navigate("/login", { replace: true });
          return;
        }

        const response = await fetch(
          `http://localhost:5000/api/posts/${postId}/comments`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            signal: controller.signal,
          },
        );

        if (response.status === 401) {
          sessionStorage.removeItem("token");
          navigate("/login", { replace: true });
          return;
        }
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Yorumlar getirilemedi.");
        }

        setComments(data.comments);
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(error.message || "Yorumlar getirirken hata oluştu.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    getComments();

    return () => controller.abort();
  }, [postId, navigate]);

  const handleCommentSubmit = async (e) => {
    e.preventDefault();

    if (isSubmitting || loading || deletingCommentId !== null) return;

    setSubmitError("");

    if (content.trim() === "" || content.trim().length > 500) {
      setSubmitError("İçerik boş olamaz veya 500 karakteri aşamaz.");
      return;
    }

    const token = sessionStorage.getItem("token");

    if (!token) {
      navigate("/login", { replace: true });
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch(
        `http://localhost:5000/api/posts/${postId}/comments`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ content: content.trim() }),
        },
      );
      if (response.status === 401) {
        sessionStorage.removeItem("token");
        navigate("/login", { replace: true });
        return;
      }
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Yorumlar gönderilemedi.");
      }

      setComments((previousComments) =>
        [data.comment, ...previousComments].slice(0, 20),
      );

      setContent("");
      onCommentCreated(postId);
    } catch (error) {
      setSubmitError(error.message || "Gönderme sırasında hata oluştu.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCommentDelete = async (commentId) => {
    if (deletingCommentId !== null || isSubmitting || loading) return;

    setDeleteError("");
    const token = sessionStorage.getItem("token");

    if (!token) {
      navigate("/login", { replace: true });
      return;
    }

    setDeletingCommentId(commentId);

    try {
      const response = await fetch(
        `http://localhost:5000/api/posts/${postId}/comments/${commentId}`,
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

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Yorum silinemedi.");
      }

      setComments((previousComments) =>
        previousComments.filter((comment) => comment._id !== commentId),
      );

      onCommentDeleted(postId);
      deleteDialogRef.current.close();
      setCommentToDelete(null);
    } catch (error) {
      setDeleteError(error.message || "Yorum silme hata oluştu.");
    } finally {
      setDeletingCommentId(null);
    }
  };

  return (
    <div className="postCardCommentsList">
      {!loading && !error && comments.length === 0 && <p>Henüz yorum yok.</p>}
      {loading && <p>Yorumlar yükleniyor...</p>}
      {error && <p role="alert">{error}</p>}
      <form className="postCardComments" onSubmit={handleCommentSubmit}>
        <label htmlFor={`comment-${postId}`}>Yorumunuz</label>
        <textarea
          id={`comment-${postId}`}
          name="commentArea"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          maxLength={500}
          disabled={isSubmitting}
        ></textarea>
        {submitError && <p role="alert">{submitError}</p>}
        <button
          type="submit"
          disabled={isSubmitting || loading || deletingCommentId !== null}
        >
          Yorum Yap
        </button>
      </form>
      {comments.map((comment) => (
        <div className="postCardComment" key={comment._id}>
          <div className="postCardCommentUser">
            {comment.author
              ? `${comment.author.name} ${comment.author.surname}`.trim()
              : "Kullanıcı bulunamadı"}
          </div>

          <p>{comment.content}</p>

          <time dateTime={comment.createdAt}>
            {new Date(comment.createdAt).toLocaleString("tr-TR")}
          </time>
          {comment.canDelete && (
            <button
              type="button"
              className="deleteButton"
              onClick={() => openDeleteDialog(comment)}
              disabled={deletingCommentId !== null || isSubmitting || loading}
            >
              Sil
            </button>
          )}
        </div>
      ))}
      <dialog
        ref={deleteDialogRef}
        className="deleteDialog"
        aria-labelledby={`delete-comment-title-${postId}`}
        onCancel={(event) => {
          event.preventDefault();
          closeDeleteDialog();
        }}
      >
        <h2 id={`delete-comment-title-${postId}`}>Yorumu sil</h2>

        <p>Bu yorumu silmek istiyor musun?</p>
        <p>{commentToDelete?.content}</p>

        {deleteError && <p role="alert">{deleteError}</p>}

        <div className="deleteDialogActions">
          <button
            type="button"
            onClick={closeDeleteDialog}
            disabled={deletingCommentId !== null}
          >
            Vazgeç
          </button>

          <button
            type="button"
            onClick={() => handleCommentDelete(commentToDelete._id)}
            disabled={!commentToDelete || deletingCommentId !== null}
          >
            {deletingCommentId !== null ? "Siliniyor..." : "Sil"}
          </button>
        </div>
      </dialog>
    </div>
  );
}

export default CommentSections;
