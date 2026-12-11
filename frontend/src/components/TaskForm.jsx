import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import api from "../api";

const API_URL = `${import.meta.env.VITE_API_URL || "http://localhost:3000"}/api/tasks`;
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const taskSchema = z.object({
  title: z.string().trim().min(3, "Title must be 3-120 characters.").max(120, "Title must be 3-120 characters."),
  description: z.string(),
  status: z.enum(["todo", "in-progress", "done"]),
  owner: z.string(),
});

const TaskForm = ({ task, onSubmit, onCancel, onAttachmentsChange }) => {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: task?.title ?? "",
      description: task?.description ?? "",
      status: task?.status ?? "todo",
      owner: task?.owner ?? "",
    },
  });
  const [attachments, setAttachments] = useState(task?.attachments ?? []);
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileError, setFileError] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [removingFileId, setRemovingFileId] = useState(null);
  const fileInputRef = useRef(null);

  const handleFileSelect = (e) => {
    setFileError("");
    const file = e.target.files?.[0] ?? null;
    if (file && file.size > MAX_FILE_SIZE) {
      setSelectedFile(null);
      e.target.value = "";
      setFileError("File must be 5 MB or less.");
      return;
    }
    setSelectedFile(file);
  };

  const handleUpload = async () => {
    if (!task?._id || !selectedFile) return;
    setFileError("");
    const formData = new FormData();
    formData.append("file", selectedFile);
    setIsUploading(true);
    try {
      const { data } = await api.post(`${API_URL}/${task._id}/attachments`, formData);
      const nextAttachments = [...attachments, data.attachment];
      setAttachments(nextAttachments);
      onAttachmentsChange(nextAttachments);
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (uploadError) {
      setFileError(uploadError.response?.data?.message || "Unable to upload file.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemoveAttachment = async (fileId) => {
    setFileError("");
    setRemovingFileId(fileId);
    try {
      await api.delete(`${API_URL}/${task._id}/attachments/${fileId}`);
      const nextAttachments = attachments.filter((file) => file._id !== fileId);
      setAttachments(nextAttachments);
      onAttachmentsChange(nextAttachments);
    } catch (deleteError) {
      setFileError(deleteError.response?.data?.message || "Unable to remove attachment.");
    } finally {
      setRemovingFileId(null);
    }
  };

  return (
    <form
      onSubmit={handleSubmit((formData) => onSubmit(formData, task ? null : selectedFile))}
      className="mb-6 border rounded p-4 bg-white space-y-3"
    >
      <h2 className="text-lg font-semibold">{task ? "Edit task" : "New Task"}</h2>

      <div>
        <input
          placeholder="Title"
          {...register("title")}
          className={`border p-2 w-full rounded ${errors.title ? "border-red-500" : ""}`}
        />
        {errors.title && <p className="text-red-600 text-sm mt-1">{errors.title.message}</p>}
      </div>

      <textarea placeholder="Description" {...register("description")} rows={2} className="border p-2 w-full rounded" />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <select {...register("status")} className="border p-2 rounded">
          <option value="todo">To do</option>
          <option value="in-progress">Doing</option>
          <option value="done">Done</option>
        </select>

        <input placeholder="Owner" {...register("owner")} className="border p-2 rounded" />
      </div>

      <section className="border border-slate-300 rounded p-4 space-y-3">
        <div>
          <h3 className="font-medium">Attachments</h3>
          <p className="text-sm text-zinc-600">
            {task?._id
              ? "Add or remove files for this task."
              : "Choose a file now; it will upload when you create the task."}
          </p>
        </div>
        {task?._id && (
          <>
          {attachments.length === 0 && <p className="text-sm text-zinc-500">No attachments yet.</p>}
          {attachments.map((file) => (
            <div key={file._id} className="flex items-center justify-between gap-3 border border-slate-200 rounded p-2 text-sm">
              <a href={file.url} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline truncate">
                {file.name}
              </a>
              <button
                type="button"
                onClick={() => handleRemoveAttachment(file._id)}
                disabled={isUploading || removingFileId !== null}
                className="border border-red-300 text-red-600 px-3 py-1 rounded hover:bg-red-50 disabled:opacity-50"
              >
                {removingFileId === file._id ? "Removing..." : "Remove"}
              </button>
            </div>
          ))}
          </>
        )}
        {fileError && <p className="text-red-600 text-sm">{fileError}</p>}
        <div className="flex flex-wrap items-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            onChange={handleFileSelect}
            disabled={isUploading || removingFileId !== null}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading || removingFileId !== null}
            className="border border-slate-400 px-3 py-2 rounded text-sm hover:bg-slate-50 disabled:opacity-50"
          >
            Choose file
          </button>
          <span className="text-sm text-zinc-600">
            {selectedFile ? selectedFile.name : "No file selected"}
          </span>
          {task?._id && (
            <button
              type="button"
              onClick={handleUpload}
              disabled={!selectedFile || isUploading || removingFileId !== null}
              className="bg-blue-600 text-white px-3 py-2 rounded text-sm hover:bg-blue-700 disabled:opacity-50"
            >
              {isUploading ? "Uploading..." : "Attach file"}
            </button>
          )}
        </div>
      </section>

      <div className="flex justify-between pt-2">
        <button type="button" onClick={onCancel} disabled={isUploading || removingFileId !== null} className="border px-4 py-2 rounded text-sm">
          Cancel
        </button>
        <button type="submit" disabled={isSubmitting || isUploading || removingFileId !== null} className="bg-zinc-900 text-white px-4 py-2 rounded text-sm">
          {isSubmitting
            ? task ? "Saving..." : selectedFile ? "Creating task and uploading..." : "Creating task..."
            : task ? "Save changes" : selectedFile ? "Create task & attach file" : "Save task"}
        </button>
      </div>
    </form>
  );
};

export default TaskForm;
