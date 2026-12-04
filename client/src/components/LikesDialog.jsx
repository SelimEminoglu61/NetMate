import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";

function LikesDialog({ post, onClose }) {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    const getUsers = async () => {
      setLoading(true);
      setError("");

      try {
        const token = sessionStorage.getItem("token");

        if (!token) {
          navigate("/login", { replace: true });
          return;
        }

        const response = await fetch(
          `http://localhost:5000/api/posts/${post.id}/likes`,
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
          throw new Error(data.message || "Beğenenler getirilemedi.");
        }

        setUsers(data.users);
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(error.message || "Beğenenler getirilemedi.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    getUsers();

    return () => controller.abort();
  }, [post.id, navigate]);

  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog.open) {
      dialog.showModal();
    }

    return () => dialog.close();
  }, []);

  const handleClose = () => {
    dialogRef.current.close();
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      className="likesDialog"
      aria-labelledby="likes-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        handleClose();
      }}
    >
      <h2 id="likes-dialog-title">Beğenenler</h2>
      {loading ? (
        <p>Beğenenler yükleniyor...</p>
      ) : error ? (
        <p role="alert">{error}</p>
      ) : users.length === 0 ? (
        <p>Henüz beğenen yok.</p>
      ) : (
        <ul>
          {users.map((user) => (
            <li key={user._id}>
              {user.name} {user.surname}
            </li>
          ))}
        </ul>
      )}
      <button type="button" className="closeButton" onClick={handleClose}>
        Kapat
      </button>
    </dialog>
  );
}

export default LikesDialog;
