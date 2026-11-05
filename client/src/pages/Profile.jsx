import { NavLink, useNavigate } from "react-router-dom";
import { useState, useEffect, useCallback } from "react";
import Header from "../components/Header";

function Profile() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const getUserData = useCallback(async () => {
    const token = sessionStorage.getItem("token");

    if (!token) {
      setError(new Error("No token found"));
      setIsLoading(false);
      return;
    }

    try {
      const response = await fetch("http://localhost:5000/api/users/me", {
        method: "GET",
        credentials: "include",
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

      if (response.ok) {
        const data = await response.json();
        console.log("User data fetched:", data);

        setUser(data);
      } else {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to fetch user data");
      }
    } catch (error) {
      setError(error);
    } finally {
      setIsLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    getUserData();
  }, [getUserData]);

  const [activeTab, setActiveTab] = useState("posts");
  const [isOpenEditProfile, setIsOpenEditProfile] = useState(false);
  const [profileData, setProfileData] = useState({
    name: "John Doe",
    username: "@johndoe",
    bio: "Lorem ipsum dolor sit amet, consectetur adipiscing elit.",
    location: "New York, USA",
    joined: "January 2020",
    followers: 1234,
    following: 567,
    posts: 89,
  });

  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);

  const [editForm, setEditForm] = useState({ name: "", surname: "", bio: "" });
  const [suggestionsPersons, setSuggestionsPersons] = useState([
    { id: 1, name: "Alice", username: "@alice", isFollowing: false },
    { id: 2, name: "Bob", username: "@bob", isFollowing: false },
    { id: 3, name: "Charlie", username: "@charlie", isFollowing: false },
  ]);

  const handleOpenEditProfile = () => {
    if (!user) {
      return;
    }

    setSaveError(null);

    setEditForm({
      name: user.name,
      surname: user.surname,
      bio: user.bio ?? "",
    });
    setIsOpenEditProfile(true);
  };

  const handleEditProfile = async (event) => {
    try {
      event.preventDefault();

      setIsSaving(true);
      setSaveError(null);

      const token = sessionStorage.getItem("token");
      if (!token) {
        setSaveError("No token found");
        setIsSaving(false);
        navigate("/login", { replace: true });
        return;
      }

      const response = await fetch("http://localhost:5000/api/users/me", {
        method: "PATCH",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(editForm),
      });

      if (response.status === 401) {
        sessionStorage.removeItem("token");
        navigate("/login", { replace: true });
        return;
      }

      if (response.ok) {
        await getUserData();
        setIsOpenEditProfile(false);
      } else {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to update profile");
      }
    } catch (error) {
      setSaveError(error.message || "Failed to update profile.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleEditChange = (event) => {
    const { name, value } = event.target;
    setEditForm({
      ...editForm,
      [name]: value,
    });
  };

  const handleFollowToggle = (person) => {
    const selectedPerson = suggestionsPersons.find((p) => p.id === person.id);
    if (!selectedPerson) return;

    const countChange = selectedPerson.isFollowing ? -1 : 1;
    setProfileData((prevData) => ({
      ...prevData,
      following: prevData.following + countChange,
    }));

    const updatedPersons = suggestionsPersons.map((p) =>
      p.id === person.id ? { ...p, isFollowing: !p.isFollowing } : p,
    );
    setSuggestionsPersons(updatedPersons);
  };

  const postExamples = [
    { id: 1, content: "This is my first post!" },
    { id: 2, content: "Here's another post." },
    { id: 3, content: "Loving this platform!" },
    { id: 4, content: "Check out my latest update." },
    { id: 5, content: "Sharing some thoughts." },
    { id: 6, content: "Excited to be here!" },
  ];

  const mediaExamples = [
    { id: 1, content: "Media 1: Image or video content." },
    { id: 2, content: "Media 2: Another media content." },
  ];

  const likesExamples = [
    { id: 1, content: "Liked Post 1: Lorem ipsum dolor sit amet." },
    { id: 2, content: "Liked Post 2: Consectetur adipiscing elit." },
  ];

  return (
    <div className="container sideLineProfile">
      <Header />
      <div className="profilePageGrid">
        <aside className="leftSidebarProfile">
          <ul>
            <li>
              <NavLink to="/home" className="sidebarLink">
                <img
                  src="/icons/home.png"
                  alt="home icon"
                  width="24"
                  height="24"
                />

                <p>Home</p>
              </NavLink>
            </li>
            <li>
              <NavLink to="/explore" className="sidebarLink">
                <img
                  src="/icons/search.png"
                  alt="explore icon"
                  width="24"
                  height="24"
                />
                <p>Explore</p>
              </NavLink>
            </li>
            <li>
              <NavLink to="/notifications" className="sidebarLink">
                <img
                  src="/icons/messenger.png"
                  alt="messages icon"
                  width="24"
                  height="24"
                />
                <p>Messages</p>
              </NavLink>
            </li>
            <li>
              <NavLink to="/profile" className="sidebarLink">
                <img
                  src="/icons/user.png"
                  alt="profile icon"
                  width="24"
                  height="24"
                />
                <p>Profile</p>
              </NavLink>
            </li>
            <li>
              <NavLink to="/settings" className="sidebarLink">
                <img
                  src="/icons/settings.png"
                  alt="settings icon"
                  width="24"
                  height="24"
                />
                <p>Settings</p>
              </NavLink>
            </li>
          </ul>
        </aside>
        <main className="mainContentProfile">
          <div className="profileContent">
            <div className="profileBanner"></div>
            <div className="profileHeader">
              <div className="profileHeaderOne">
                <img src="/images/user.png" alt="User Profile" />
                <div className="profileInfo">
                  {isLoading ? (
                    <p>Loading...</p>
                  ) : error ? (
                    <p>Error: {error.message}</p>
                  ) : (
                    <div>
                      <h2>{user.name}</h2>
                      <p>{user.surname}</p>
                      <p>{user.bio}</p>
                    </div>
                  )}
                  <p>Username: {profileData.username}</p>

                  <p>Location: {profileData.location}</p>
                  <p>Joined: {profileData.joined}</p>
                </div>
              </div>
              <div className="profileHeaderTwo">
                <div className="profileStats">
                  <p>Follower: {profileData.followers.toLocaleString()}</p>
                  <p>Following: {profileData.following.toLocaleString()}</p>
                  <p>Posts: {profileData.posts.toLocaleString()}</p>
                  <button
                    className="editProfileButton"
                    onClick={handleOpenEditProfile}
                  >
                    Edit Profile
                  </button>
                </div>
              </div>
            </div>
            <div className="profilePosts">
              <div className="postSelection">
                <button
                  className={
                    activeTab === "posts" ? "postButton active" : "postButton"
                  }
                  onClick={() => setActiveTab("posts")}
                >
                  Posts
                </button>
                <button
                  className={
                    activeTab === "media" ? "mediaButton active" : "mediaButton"
                  }
                  onClick={() => setActiveTab("media")}
                >
                  Media
                </button>
                <button
                  className={
                    activeTab === "likes" ? "likesButton active" : "likesButton"
                  }
                  onClick={() => setActiveTab("likes")}
                >
                  Likes
                </button>
              </div>
              <div className="postsContainer">
                {activeTab === "posts" && (
                  <div className="posts">
                    {postExamples.map((post) => (
                      <p key={post.id}>
                        Post {post.id}: {post.content}
                      </p>
                    ))}
                  </div>
                )}
                {activeTab === "media" && (
                  <div className="medias">
                    {mediaExamples.map((media) => (
                      <p key={media.id}>
                        Media {media.id}: {media.content}
                      </p>
                    ))}
                  </div>
                )}
                {activeTab === "likes" && (
                  <div className="likes">
                    {likesExamples.map((like) => (
                      <p key={like.id}>{like.content}</p>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </main>
        <aside className="rightSidebarProfile">
          <div className="suggestions">
            <h3>Suggestions</h3>
            <ul>
              {suggestionsPersons.map((person) => (
                <li key={person.id}>
                  <img src="/images/user.png" alt="User Profile" />
                  <p>{person.name}</p>
                  <button
                    className={
                      person.isFollowing ? "followingButton" : "followButton"
                    }
                    onClick={() => handleFollowToggle(person)}
                  >
                    {person.isFollowing ? "Unfollow" : "Follow"}
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div className="AINetmate">
            <h3>AI Netmate</h3>
            <p>Get personalized recommendations and insights.</p>
          </div>
        </aside>
      </div>
      {isOpenEditProfile && (
        <div
          className="editProfileModal"
          onClick={() => setIsOpenEditProfile(false)}
        >
          <div
            className="editProfileContent"
            onClick={(e) => e.stopPropagation()}
          >
            <h2>Edit Profile</h2>
            <button onClick={() => setIsOpenEditProfile(false)}>Cancel</button>
            <form onSubmit={handleEditProfile}>
              <label htmlFor="name">Name:</label>
              <input
                type="text"
                id="name"
                name="name"
                value={editForm.name}
                onChange={handleEditChange}
              />
              <label htmlFor="surname">Surname:</label>
              <input
                type="text"
                id="surname"
                name="surname"
                value={editForm.surname}
                onChange={handleEditChange}
              />
              <label htmlFor="bio">Bio:</label>
              <textarea
                id="bio"
                name="bio"
                value={editForm.bio}
                onChange={handleEditChange}
              ></textarea>
              {saveError && <p className="error">{saveError}</p>}
              <button type="submit" disabled={isSaving}>
                {isSaving ? "Saving..." : "Save Changes"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Profile;
