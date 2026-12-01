import PostCreate from "./PostCreate";
import Posts from "./Posts";
import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";

function Feed() {
  const navigate = useNavigate();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const getPosts = useCallback(async () => {
    setLoading(true);
    setError(null);

    const token = sessionStorage.getItem("token");
    if (!token) {
      setLoading(false);
      navigate("/login", { replace: true });
      return;
    }

    try {
      const response = await fetch("http://localhost:5000/api/posts", {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.status === 401) {
        sessionStorage.removeItem("token");
        navigate("/login", { replace: true });
        return;
      }

      if (!response.ok) {
        throw new Error("Failed to fetch posts");
      }

      const data = await response.json();

      const feedPosts = data.posts.map((post) => ({
        ...post,
        id: post._id,
        user: post.author
          ? `${post.author.name} ${post.author.surname}`.trim()
          : "Unknown User",
        likeNumber: 0,
        liked: false,
        showComments: false,
        comments: [],
      }));

      setPosts(feedPosts);
    } catch {
      setError("Bir hata oluştu. Lütfen tekrar deneyin.");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    getPosts();
  }, [getPosts]);

  return (
    <div className="feedHome">
      <PostCreate onPostCreated={getPosts} />
      {loading ? (
        <p>Gönderiler yükleniyor...</p>
      ) : error ? (
        <p role="alert">{error}</p>
      ) : posts.length === 0 ? (
        <p>Henüz gönderi yok.</p>
      ) : (
        <Posts posts={posts} setPosts={setPosts} />
      )}
    </div>
  );
}

export default Feed;
