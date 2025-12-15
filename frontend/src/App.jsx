import { useState, useEffect } from "react";
import Login from "./pages/Login";
import Register from "./pages/register";
import TaskList from "./pages/tasklist";
import AddTask from "./pages/addtask";

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);


  useEffect(() => {
    const token = localStorage.getItem("accessToken");
    if (token) {
      setIsLoggedIn(true);
    }
  }, []);

  function handleLogout() {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    setIsLoggedIn(false);
  }


  if (!isLoggedIn) {
    return (
      <div>
        <h1>Welcome</h1>
        <Login onLoginSuccess={() => setIsLoggedIn(true)} />
        <hr />
        <Register />
      </div>
    );
  }


  return (
    <div>
      <h2>Tasks</h2>
      <button onClick={handleLogout}>Logout</button>

      <AddTask onTaskAdded={() => window.location.reload()} />
      <TaskList />
    </div>
  );
}
