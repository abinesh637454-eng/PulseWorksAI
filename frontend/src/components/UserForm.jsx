import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const userSchema = z.object({
  username: z.string().trim().min(1, "Enter a username."),
  email: z.string().trim().email("Enter a valid email address."),
});

const UserForm = ({ user, onSubmit, onCancel }) => {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(userSchema),
    defaultValues: {
      username: user?.username ?? "",
      email: user?.email ?? "",
    },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="mb-8 rounded-xl border border-zinc-300 bg-white p-6">
      <h2 className="mb-4 text-2xl font-semibold">
        {user ? "Edit user" : "Add a user"}
      </h2>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-base font-medium">
          Username:
          <input
            placeholder="Enter a user name"
            {...register("username")}
            className="mt-1 w-full rounded border border-zinc-300 p-2.5 text-base"
          />
          {errors.username && (
            <span className="mt-1 block text-sm text-red-700">{errors.username.message}</span>
          )}
        </label>

        <label className="block text-base font-medium">
          Email:
          <input
            placeholder="Enter an email"
            type="email"
            {...register("email")}
            className="mt-1 w-full rounded border border-zinc-300 p-2.5 text-base"
          />
          {errors.email && (
            <span className="mt-1 block text-sm text-red-700">{errors.email.message}</span>
          )}
        </label>
      </div>

      <div className="mt-5 flex gap-3">
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-lg bg-zinc-900 px-4 py-2 text-base font-medium text-white"
        >
          {isSubmitting ? "Saving..." : user ? "Save changes" : "Add user"}
        </button>

        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-zinc-300 px-4 py-2 text-base font-medium"
        >
          Cancel
        </button>
      </div>
    </form>
  );
};

export default UserForm;
