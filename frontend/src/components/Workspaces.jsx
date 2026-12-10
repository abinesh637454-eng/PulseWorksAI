import { useEffect, useState } from "react";
import api from "../api";

const WORKSPACE_URL = "/api/workspace";

const Workspaces = () => {
  const [workspaces, setWorkspaces] = useState([]);
  const [selectedWorkspace, setSelectedWorkspace] = useState(null);
  const [details, setDetails] = useState(null);
  const [workspaceName, setWorkspaceName] = useState("");
  const [memberEmail, setMemberEmail] = useState("");
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDescription, setTaskDescription] = useState("");
  const [assignedUserId, setAssignedUserId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get(WORKSPACE_URL)
      .then(({ data }) => {
        setWorkspaces(data);
        setSelectedWorkspace(data[0] || null);
      })
      .catch((requestError) => {
        setError(requestError.response?.data?.message || "Unable to load workspaces.");
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedWorkspace) return undefined;

    let active = true;
    Promise.all([
      api.get(`${WORKSPACE_URL}/${selectedWorkspace._id}/members`),
      api.get(`${WORKSPACE_URL}/${selectedWorkspace._id}/tasks`)
    ])
      .then(([membersResponse, tasksResponse]) => {
        if (active) {
          setDetails({
            workspaceId: selectedWorkspace._id,
            members: membersResponse.data,
            tasks: tasksResponse.data
          });
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.response?.data?.message || "Unable to load workspace details.");
          setDetails({
            workspaceId: selectedWorkspace._id,
            members: [],
            tasks: []
          });
        }
      });

    return () => {
      active = false;
    };
  }, [selectedWorkspace]);

  const hasSelectedWorkspaceDetails = Boolean(
    selectedWorkspace && details?.workspaceId === selectedWorkspace._id
  );
  const members = hasSelectedWorkspaceDetails ? details.members : [];
  const tasks = hasSelectedWorkspaceDetails ? details.tasks : [];
  const detailsLoading = Boolean(selectedWorkspace) && details?.workspaceId !== selectedWorkspace._id;
  const selectedAssigneeId = members.some((member) => member._id === assignedUserId)
    ? assignedUserId
    : members[0]?._id || "";

  const createWorkspace = async (event) => {
    event.preventDefault();
    const name = workspaceName.trim();
    if (!name) return;

    setError("");
    try {
      const { data } = await api.post(`${WORKSPACE_URL}/add`, {
        content: { name }
      });
      const workspace = { ...data.result, isAdmin: true };
      setWorkspaces((current) => [workspace, ...current]);
      setSelectedWorkspace(workspace);
      setWorkspaceName("");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to create workspace.");
    }
  };

  const addMember = async (event) => {
    event.preventDefault();
    const email = memberEmail.trim();
    if (!email || !selectedWorkspace || detailsLoading) return;

    setError("");
    try {
      const { data } = await api.post(
        `${WORKSPACE_URL}/addUser/${selectedWorkspace._id}`,
        { email }
      );
      setDetails((current) => {
        if (current?.workspaceId !== selectedWorkspace._id) return current;
        const alreadyAdded = current.members.some((member) => member._id === data.result.id);
        return {
          ...current,
          members: alreadyAdded ? current.members : [...current.members, {
            _id: data.result.id,
            name: data.result.name,
            email: data.result.email
          }]
        };
      });
      setMemberEmail("");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to add member.");
    }
  };

  const addTask = async (event) => {
    event.preventDefault();
    const title = taskTitle.trim();
    if (!title || !selectedWorkspace || !selectedAssigneeId) return;

    setError("");
    try {
      const { data } = await api.post(
        `${WORKSPACE_URL}/${selectedWorkspace._id}/tasks`,
        {
          title,
          description: taskDescription.trim(),
          assignedUserId: selectedAssigneeId
        }
      );
      setDetails((current) => current?.workspaceId === selectedWorkspace._id
        ? { ...current, tasks: [data, ...current.tasks] }
        : current);
      setTaskTitle("");
      setTaskDescription("");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to add task.");
    }
  };

  const deleteTask = async (task) => {
    if (!window.confirm(`Delete "${task.title}"?`)) return;

    setError("");
    try {
      await api.delete(`${WORKSPACE_URL}/${selectedWorkspace._id}/tasks/${task._id}`);
      setDetails((current) => current?.workspaceId === selectedWorkspace._id
        ? { ...current, tasks: current.tasks.filter((item) => item._id !== task._id) }
        : current);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to delete task.");
    }
  };

  const deleteWorkspace = async (workspace) => {
    if (!window.confirm(`Delete "${workspace.workspaceName}" and its tasks?`)) return;

    setError("");
    try {
      await api.delete(`${WORKSPACE_URL}/${workspace._id}`);
      const remaining = workspaces.filter((item) => item._id !== workspace._id);
      setWorkspaces(remaining);
      if (selectedWorkspace?._id === workspace._id) {
        setSelectedWorkspace(remaining[0] || null);
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to delete workspace.");
    }
  };

  return (
    <main className="mx-auto grid min-h-[calc(100vh-48px)] max-w-6xl gap-6 p-4 md:grid-cols-[280px_1fr] md:p-8">
      <aside className="rounded-xl border border-slate-200 bg-white p-5">
        <h1 className="mb-4 text-2xl font-semibold text-slate-900">Workspaces</h1>
        <form className="mb-5 flex gap-2" onSubmit={createWorkspace}>
          <input
            aria-label="Workspace name"
            className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
            placeholder="Workspace name"
            value={workspaceName}
            onChange={(event) => setWorkspaceName(event.target.value)}
            maxLength={80}
          />
          <button
            className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
            type="submit"
          >
            Add
          </button>
        </form>

        {loading ? (
          <p className="text-sm text-slate-600">Loading workspaces...</p>
        ) : workspaces.length ? (
          <ul className="space-y-2">
            {workspaces.map((workspace) => (
              <li key={workspace._id} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setError("");
                    setSelectedWorkspace(workspace);
                  }}
                  className={`min-w-0 flex-1 rounded-lg px-3 py-2 text-left text-sm ${
                    selectedWorkspace?._id === workspace._id
                      ? "bg-blue-50 font-medium text-blue-700"
                      : "hover:bg-slate-50"
                  }`}
                >
                  {workspace.workspaceName}
                </button>
                {workspace.isAdmin && (
                  <button
                    type="button"
                    onClick={() => deleteWorkspace(workspace)}
                    className="rounded border border-red-200 px-2 py-1 text-xs text-red-700 hover:bg-red-50"
                  >
                    Delete
                  </button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-slate-600">No workspaces yet.</p>
        )}
      </aside>

      <section className="space-y-5">
        {error && (
          <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">
            {error}
          </p>
        )}

        {!selectedWorkspace ? (
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
            Create or select a workspace to manage its members and tasks.
          </div>
        ) : (
          <>
            <header className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-5">
              <div>
                <h2 className="text-2xl font-semibold text-slate-900">
                  {selectedWorkspace.workspaceName}
                </h2>
                <p className="text-sm text-slate-600">
                  {selectedWorkspace.isAdmin ? "Workspace admin" : "Workspace member"}
                </p>
              </div>
            </header>

            {selectedWorkspace.isAdmin && (
              <form onSubmit={addMember} className="rounded-xl border border-slate-200 bg-white p-5">
                <h3 className="mb-3 text-lg font-semibold">Add a member</h3>
                <div className="flex flex-wrap gap-2">
                  <input
                    aria-label="Member email"
                    className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    type="email"
                    placeholder="Member email address"
                    value={memberEmail}
                    onChange={(event) => setMemberEmail(event.target.value)}
                    required
                  />
                  <button
                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                    type="submit"
                    disabled={detailsLoading}
                  >
                    Add member
                  </button>
                </div>
              </form>
            )}

            <section className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="mb-3 text-lg font-semibold">Members</h3>
              {detailsLoading ? (
                <p className="text-sm text-slate-600">Loading members...</p>
              ) : members.length ? (
                <ul className="space-y-2">
                  {members.map((member) => (
                    <li key={member._id} className="flex flex-wrap justify-between gap-2 text-sm">
                      <span className="font-medium text-slate-900">{member.name}</span>
                      <span className="text-slate-600">{member.email}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-600">No members found.</p>
              )}
            </section>

            {selectedWorkspace.isAdmin && (
              <form onSubmit={addTask} className="rounded-xl border border-slate-200 bg-white p-5">
                <h3 className="mb-3 text-lg font-semibold">Add and assign a task</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    aria-label="Task title"
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    placeholder="Task title"
                    value={taskTitle}
                    onChange={(event) => setTaskTitle(event.target.value)}
                    maxLength={120}
                    required
                  />
                  <select
                    aria-label="Assign task to"
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    value={selectedAssigneeId}
                    onChange={(event) => setAssignedUserId(event.target.value)}
                    required
                  >
                    {members.map((member) => (
                      <option key={member._id} value={member._id}>{member.name} ({member.email})</option>
                    ))}
                  </select>
                </div>
                <textarea
                  aria-label="Task description"
                  className="mt-3 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  placeholder="Task description (optional)"
                  value={taskDescription}
                  onChange={(event) => setTaskDescription(event.target.value)}
                  rows={2}
                />
                <button
                  className="mt-3 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                  type="submit"
                  disabled={detailsLoading || !members.length}
                >
                  Add task
                </button>
              </form>
            )}

            <section className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="mb-3 text-lg font-semibold">Workspace tasks</h3>
              {detailsLoading ? (
                <p className="text-sm text-slate-600">Loading tasks...</p>
              ) : tasks.length ? (
                <ul className="space-y-3">
                  {tasks.map((task) => (
                    <li key={task._id} className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-slate-200 p-3">
                      <div>
                        <p className="font-medium text-slate-900">{task.title}</p>
                        {task.description && <p className="text-sm text-slate-600">{task.description}</p>}
                        <p className="mt-1 text-xs text-slate-600">
                          Assigned to {task.owner} · {task.status}
                        </p>
                      </div>
                      {selectedWorkspace.isAdmin && (
                        <button
                          type="button"
                          onClick={() => deleteTask(task)}
                          className="rounded border border-red-200 px-3 py-1 text-sm text-red-700 hover:bg-red-50"
                        >
                          Delete
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-600">No tasks yet.</p>
              )}
            </section>
          </>
        )}
      </section>
    </main>
  );
};

export default Workspaces;
