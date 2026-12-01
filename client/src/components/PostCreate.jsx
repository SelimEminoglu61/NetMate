import { useState } from "react";
import { useNavigate } from "react-router-dom";

function PostCreate({ onPostCreated }) {
  const navigate = useNavigate();
  const [content, setContent] = useState("");
  const [error, setError] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [title, setTitle] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSaving) return;
    setError(null);

    if (
      typeof title !== "string" ||
      typeof content !== "string" ||
      title.trim() === "" ||
      content.trim() === ""
    ) {
      setError("Başlık ve içerik gereklidir ve boş olamaz.");

      return;
    }

    if (title.trim().length > 100) {
      setError("Başlık en fazla 100 karakter olabilir.");

      return;
    }

    if (content.trim().length > 1000) {
      setError("İçerik en fazla 1000 karakter olabilir.");

      return;
    }

    const token = sessionStorage.getItem("token");
    if (!token) {
      setError("Kullanıcı doğrulaması başarısız. Lütfen tekrar giriş yapın.");

      navigate("/login", { replace: true });
      return;
    }
    setIsSaving(true);

    try {
      const response = await fetch("http://localhost:5000/api/posts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ title: title.trim(), content: content.trim() }),
      });

      if (response.status === 401) {
        sessionStorage.removeItem("token");
        setError("Kullanıcı doğrulaması başarısız. Lütfen tekrar giriş yapın.");

        navigate("/login", { replace: true });
        return;
      }

      if (!response.ok) {
        const errorData = await response.json();
        setError(errorData.message || "Gönderi oluşturulamadı.");

        return;
      }

      setContent("");
      setTitle("");

      await onPostCreated();
    } catch {
      setError("Bir hata oluştu. Lütfen tekrar deneyin.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form className="postCreate" onSubmit={handleSubmit}>
      <div className="postCreateTop">
        <label htmlFor="post-title">Başlık</label>
        <input
          id="post-title"
          name="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Gönderi başlığı"
        />
        <label htmlFor="post-content">İçerik</label>
        <input
          id="post-content"
          name="content"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Ne düşünüyorsun?"
        />
      </div>

      <div className="postCreateBottom">
        {error && <p className="error">{error}</p>}
        <button type="submit" disabled={isSaving}>
          {isSaving ? "Paylaşıyor..." : "Paylaş"}
        </button>
      </div>
    </form>
  );
}

export default PostCreate;
