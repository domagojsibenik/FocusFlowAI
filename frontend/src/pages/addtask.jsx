import { useState } from "react";

export default function AddTask() {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();

    const token = localStorage.getItem("accessToken");

    await fetch("http://127.0.0.1:8000/task/tasks/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        title,
        date: date || null,
        start_time: start || null,
        end_time: end || null,
      }),
    });

    setTitle("");
    setDate("");
    setStart("");
    setEnd("");
    
  
    window.location.reload();
  }

  return (
    <form onSubmit={handleSubmit}>
      <h3>Add Task</h3>
      <input
        placeholder="Task title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        required
      />
      <br></br>
      <input type="date" value={date} onChange={e => setDate(e.target.value)} />
      <br />
      <input type="time" value={start} onChange={e => setStart(e.target.value)} />
      <br />
      <input type="time" value={end} onChange={e => setEnd(e.target.value)} />
      <br />
      <button>Add</button>
    </form>
  );
}
