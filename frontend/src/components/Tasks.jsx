import { useEffect, useState } from "react";
import { Link } from "react-router";
import TaskForm from "./TaskForm";
import api from "../api";

const API_URL = `${import.meta.env.VITE_API_URL || "http://localhost:3000"}/api/tasks`;

const Tasks = () => {
  const [tasks, setTasks] = useState([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("tasks");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [feed, setFeed] = useState([]);

  useEffect(() => {
    api.get(API_URL)
      .then(({ data }) => {
        const list = Array.isArray(data) ? data : [];
        setTasks(list);
        setFeed([`Loaded ${list.length} task(s)`]);
      })
      .catch((requestError) => {
        setError(requestError.response?.data?.message || "Unable to load tasks.");
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (formData, initialAttachment) => {
    setError("");
    const payload = { ...formData, owner: formData.owner.trim() || "Unassigned" };

    if (editingTask) {
      try {
        const { data } = await api.put(`${API_URL}/${editingTask._id}`, payload);
        const updated = data.updatedTask ?? data;
        setTasks((current) => current.map((task) => (task._id === updated._id ? updated : task)));
        setFeed((current) => [`Updated "${updated.title}"`, ...current]);
        setEditingTask(null);
        setIsFormOpen(false);
      } catch {
        setError("Unable to save task.");
      }
      return;
    }

    try {
      const { data: createdTask } = await api.post(API_URL, payload);
      let savedTask = createdTask;

      if (initialAttachment) {
        const formData = new FormData();
        formData.append("file", initialAttachment);
        try {
          const { data } = await api.post(`${API_URL}/${createdTask._id}/attachments`, formData);
          savedTask = {
            ...createdTask,
            attachments: [...(createdTask.attachments ?? []), data.attachment],
          };
        } catch (uploadError) {
          const message = uploadError.response?.data?.message || "Unable to upload the selected file.";
          setError(`Task created, but the attachment failed: ${message} You can retry from Edit.`);
        }
      }

      setTasks((current) => [...current, savedTask]);
      setFeed((current) => [`Created "${createdTask.title}"`, ...current]);
      setEditingTask(null);
      setIsFormOpen(false);
    } catch {
      setError("Unable to save task.");
    }
  };

  const handleAttachmentsChange = (attachments) => {
    const taskId = editingTask?._id;
    if (!taskId) return;
    setEditingTask((current) => current ? { ...current, attachments } : current);
    setTasks((current) => current.map((task) => (
      task._id === taskId ? { ...task, attachments } : task
    )));
  };

  const handleDelete = (task) => {
    if (!window.confirm(`Delete "${task.title}"?`)) return;
    return api.delete(`${API_URL}/${task._id}`)
      .then(() => {
        setTasks(tasks.filter((t) => t._id !== task._id));
        setFeed((f) => [`Deleted "${task.title}"`, ...f]);
      })
      .catch(() => setError("Unable to delete task."));
  };

  const visibleTasks = tasks.filter((t) => {
    const okStatus = filter === "all" || t.status === filter;
    const okSearch = t.title.toLowerCase().includes(search.toLowerCase());
    return okStatus && okSearch;
  });

  return (
    <div className="w-full min-h-screen p-6 bg-slate-50 flex flex-col md:flex-row gap-6">
      <aside className="flex md:flex-col gap-2 md:w-44 shrink-0 border border-slate-200 rounded p-3 bg-white">
        {["tasks", "analytics", "settings", "admin"].map((name) => (
          <button
            key={name}
            onClick={() => setTab(name)}
            className={`border px-3 py-2.5 rounded text-left capitalize text-base ${
              tab === name
                ? "bg-blue-600 text-white border-blue-600"
                : "bg-white border-slate-200 hover:bg-slate-100"
            }`}
          >
            {name}
          </button>
        ))}
      </aside>

      <main className="flex-1 border border-slate-200 rounded p-5 bg-white">
        {tab === "tasks" && (
          <>
            <div className="flex flex-wrap justify-between items-center gap-3 mb-8">
              <h1 className="text-3xl font-bold">Tasks</h1>
              <input
                placeholder="Search..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="border border-slate-300 p-2.5 rounded text-base"
              />
              {!isFormOpen && (
                <button
                  onClick={() => { setEditingTask(null); setIsFormOpen(true); }}
                  className="bg-blue-600 text-white px-4 py-2.5 rounded text-base hover:bg-blue-700"
                >
                  + New Task
                </button>
              )}
            </div>

            <div className="flex gap-2 mb-6">
              {[["all", "All"], ["todo", "To do"], ["in-progress", "Doing"], ["done", "Done"]].map(([val, label]) => (
                <button
                  key={val}
                  onClick={() => setFilter(val)}
                  className={`border px-4 py-1.5 rounded-full text-base ${
                    filter === val
                      ? "bg-blue-600 text-white border-blue-600"
                      : "bg-slate-100 border-slate-200"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {error && <p className="text-sm mb-3">{error}</p>}

            {isFormOpen && (
              <TaskForm
                key={editingTask?._id ?? "new-task"}
                task={editingTask}
                onSubmit={handleSave}
                onAttachmentsChange={handleAttachmentsChange}
                onCancel={() => { setEditingTask(null); setIsFormOpen(false); }}
              />
            )}

            {loading ? (
              <p className="text-sm">Loading...</p>
            ) : error ? null : visibleTasks.length === 0 ? (
              <p className="text-sm">No tasks found.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {visibleTasks.map((task) => (
                  <div key={task._id} className="border border-slate-200 rounded p-4 bg-slate-50">
                    <Link to={`/tasks/${task._id}`} className="font-semibold text-xl hover:underline block mb-2">
                      {task.title}
                    </Link>
                    <div className="flex gap-2 text-sm mb-2">
                      <span className={`px-2.5 py-1 rounded ${
                        task.status === "done"
                          ? "bg-green-100"
                          : task.status === "in-progress"
                          ? "bg-blue-100"
                          : "bg-slate-200"
                      }`}>
                        {task.status}
                      </span>
                    </div>
                    <div className="flex gap-2 text-sm">
                      <Link to={`/tasks/${task._id}`} className="border border-blue-200 bg-white px-3 py-1 rounded">View</Link>
                      <button
                        onClick={() => { setEditingTask(task); setIsFormOpen(true); }}
                        className="border border-slate-300 bg-white px-3 py-1 rounded"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(task)}
                        className="border border-red-200 bg-white px-3 py-1 rounded"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {tab === "analytics" && (
          <div className="border rounded p-5 bg-white">
            <h2 className="text-xl font-bold mb-3">Analytics</h2>
            <p className="text-sm">Total: {tasks.length}</p>
            <p className="text-sm">To do: {tasks.filter((t) => t.status === "todo").length}</p>
            <p className="text-sm">Doing: {tasks.filter((t) => t.status === "in-progress").length}</p>
            <p className="text-sm">Done: {tasks.filter((t) => t.status === "done").length}</p>
          </div>
        )}

        {tab === "settings" && (
          <div className="border rounded p-5 bg-white">
            <h2 className="text-xl font-bold mb-2">Settings</h2>
            <p className="text-sm">Workspace: PulseWorks AI</p>
          </div>
        )}

        {tab === "admin" && (
          <div className="border rounded p-5 bg-white">
            <h2 className="text-xl font-bold mb-3">Admin</h2>
            <Link to="/user" className="bg-zinc-900 text-white px-4 py-2 rounded text-sm inline-block">
              Manage Users
            </Link>
          </div>
        )}
      </main>

      <aside className="md:w-64 shrink-0 border border-slate-200 rounded p-4 bg-white">
        <h2 className="text-lg font-semibold mb-3">Activity feed</h2>
        <ul className="space-y-2 text-sm">
          {feed.map((item, i) => <li key={i} className="border-b pb-1">{item}</li>)}
        </ul>
      </aside>
    </div>
  );
};

export default Tasks;
