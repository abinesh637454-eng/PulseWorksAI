import { NavLink } from "react-router";

const Navbar = () =>{
    return(
        <div className="bg-red-600 px-4 py-2 text-white flex justify-between">
            LOGO

            <div className="flex gap-3">
                <NavLink to="/workspaces">Workspaces</NavLink>
                <NavLink to="/user">Users</NavLink>
                <NavLink to="/tasks">Tasks</NavLink>
            </div>
        </div>
    )
}

export default Navbar