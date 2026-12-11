import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import api from "../api";

const API_URL = `${import.meta.env.VITE_API_URL || "http://localhost:3000"}/api/tasks`;

const TaskDetail = () => {
  const { id } = useParams();
  const [task, setTask] = useState(null);
  const [error, setError] = useState("");
  const [summary, setSummary] = useState("");
  const [summaryLabel, setSummaryLabel] = useState("");
  const [summaryError, setSummaryError] = useState("");
  const [isSummarizing, setIsSummarizing] = useState(false);

  useEffect(() => {
    api.get(`${API_URL}/${id}`)
      .then(({ data }) => setTask(data))
      .catch(() => setError("Task not found."));
  }, [id]);

  const handleSummarize = async (attachmentId) => {
    setSummary("");
    setSummaryLabel("");
    setSummaryError("");
    setIsSummarizing(true);
    try {
      const { data } = await api.post(`api/ai/summarize/${id}`, attachmentId ? { attachmentId } : {});
      setSummary(data.result);
      setSummaryLabel(data.summaryLabel);
    } catch (summaryRequestError) {
      setSummaryError(summaryRequestError.response?.data?.message || "Unable to generate a summary.");
    } finally {
      setIsSummarizing(false);
    }
  };

  if (error) return <p className="p-6 text-red-600">{error}</p>;
  if (!task) return <p className="p-6">Loading...</p>;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-8 p-4 sm:p-6 lg:p-8">
      <Link to="/tasks" className="text-blue-600 text-sm">&larr; Back to tasks</Link>

      <section className="border border-slate-400 rounded-lg bg-white p-6">
        <h1 className="text-3xl font-bold mb-4">{task.title}</h1>
        <div className="flex flex-wrap gap-2 text-sm mb-5">
          <span className="bg-zinc-100 px-3 py-1 rounded">{task.status}</span>
          {task.owner && <span className="bg-slate-100 px-3 py-1 rounded">Owner: {task.owner}</span>}
        </div>
        <h2 className="font-semibold mb-2">Description</h2>
        <p className="text-zinc-700 whitespace-pre-wrap">{task.description || "No description."}</p>
        {task.description?.trim() && (
          <button
            type="button"
            onClick={() => handleSummarize()}
            disabled={isSummarizing}
            className="mt-4 rounded bg-blue-600 px-3 py-2 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {isSummarizing ? "Summarizing..." : "Summarize description"}
          </button>
        )}
        {summary && (
          <div className="mt-5 rounded bg-blue-50 p-4">
            <h3 className="mb-2 font-semibold">AI summary: {summaryLabel}</h3>
            <p className="whitespace-pre-wrap text-zinc-700">{summary}</p>
          </div>
        )}
        {summaryError && <p className="mt-3 text-sm text-red-600">{summaryError}</p>}
      </section>

      <section className="border border-slate-400 rounded-lg bg-white p-6">
        <h2 className="text-xl font-semibold mb-4">Attachments</h2>
        {(task.attachments ?? []).length === 0 ? (
          <p className="text-sm text-zinc-500">No attachments yet.</p>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {task.attachments.map((file) => (
              <div key={file._id} className="overflow-hidden rounded-lg border border-slate-300 p-3 hover:border-slate-500">
                <a href={file.url} target="_blank" rel="noreferrer">
                  {file.resourceType === "image" ? (
                    <img src={file.url} alt={file.name} className="mb-3 h-56 w-full rounded object-contain bg-slate-50" />
                  ) : (
                    <div className="mb-3 flex h-56 items-center justify-center rounded bg-slate-50 text-slate-500">
                      Document
                    </div>
                  )}
                  <span className="block truncate font-medium text-blue-700">{file.name}</span>
                </a>
                <span className="text-sm text-zinc-500">{(file.bytes / (1024 * 1024)).toFixed(1)} MB</span>
                <button
                  type="button"
                  onClick={() => handleSummarize(file._id)}
                  disabled={isSummarizing}
                  className="mt-3 block rounded border border-blue-200 bg-white px-3 py-1 text-sm disabled:opacity-50"
                >
                  {isSummarizing ? "Summarizing..." : "Summarize file"}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default TaskDetail;
