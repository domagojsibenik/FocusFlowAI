import { useEffect, useState } from "react";

export default function TaskList() {
  const [tasks, setTasks] = useState([]);

  async function loadTasks() {
    const token = localStorage.getItem("accessToken");

    const res = await fetch("http://127.0.0.1:8000/task/tasks/", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await res.json();
    setTasks(data);
  }

  useEffect(() => {
    loadTasks();
  }, []);

  async function deleteTask(id) {
    const token = localStorage.getItem("accessToken");

    await fetch(`http://127.0.0.1:8000/task/tasks/${id}/`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    loadTasks();
  }

  return (
    <div>
      <h3>Your Tasks</h3>
      {tasks.length === 0 && <p>No tasks</p>}
      {tasks.map((task) => (
        <div key={task.id}>
          <strong>{task.title}</strong> {task.date} {task.start_time}-{task.end_time}
          <button onClick={() => deleteTask(task.id)}>Delete</button>
        </div>
      ))}
    </div>
  );
}
