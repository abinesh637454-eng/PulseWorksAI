# React + Vite

## Concepts and topics covered

- React components, hooks, and single-page application routing
- Form handling and validation with React Hook Form and Zod
- REST API requests with Axios, including loading and error states
- User signup, login, password hashing, JWT authentication, and protected routes
- Express routes and middleware with MongoDB and Mongoose
- Task management, including CRUD operations, status filters, search, and analytics
- File uploads with Multer and Cloudinary
- AI-powered task analysis and summaries with Gemini
- Authenticated real-time communication with Socket.IO
- Backend testing with Jest and Supertest

## Deploying to Vercel

Set the Vercel project root directory to `frontend`. Add the `VITE_API_URL`
environment variable in Vercel project settings and redeploy. It must be the
public URL of a running backend (for example, `https://api.example.com`), not
`localhost`. The backend must also have MongoDB Atlas network access configured
for its hosting provider.

The Vercel rewrite serves the React app for routes such as `/login` and
`/signup`, including when those URLs are opened directly.

## Creating an account and logging in

Create an account from the **Create a workspace** link on the login page, using
a password that is at least 8 characters long. Then log in with the same email
and password. If login reports **Invalid email or password**, check that the
account was created and that both values match. Password recovery is not
currently available.

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.
