import requireAuth from "../../middleware/auth.js";
import{expect, test, describe, beforeAll, jest} from "@jest/globals"

describe("Testing Authentication requirement middleware",()=>{
    let req;
    let res;
    let next;
    beforeAll(()=>{
        res={
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
    };
    next=jest.fn();

    })
    req={
        headers:{}
    }
    
      
    test('Auth head is missing',()=>{
        requireAuth(req,res,next);
        expect(res.status).toHaveBeenCalledWith(401);
        expect(res.json).toHaveBeenCalledWith({ message: "Access denied. No token provided." });
        expect(next).not.toHaveBeenCalled();
    })

      
    test('Auth token is invalid',()=>{
         req={
           headers:{
            authorization:"dharundharun"
           }
       }
        requireAuth(req,res,next);
        expect(res.status).toHaveBeenCalledWith(401);
        expect(res.json).toHaveBeenCalledWith({ message: "Access denied. No token provided." });
        expect(next).not.toHaveBeenCalled();
    })


     
     test('Auth token structure is valid but token is invalid',()=>{
         req={
        headers:{
            authorization:"Bearer dharundharun"
        }
      }
        requireAuth(req,res,next);
        expect(res.status).toHaveBeenCalledWith(401);
        expect(res.json).toHaveBeenCalledWith({ message: "Invalid token." });
        expect(next).not.toHaveBeenCalled();
    })

    test('Auth token  is valid',()=>{
        let token="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI2YjBlODg4NWRiOGQ4ZWI0MjdhN2NhNDkiLCJyb2xlIjoibWVtYmVyIiwiaWF0IjoxNzk2Nzg2NTkyLCJleHAiOjE3OTY4NzI5OTJ9.MkzAWwkEvbWvxMPh69dDSXdGIu7Rjbr0gABgtqJgi_o"

         req={
            headers:{
                authorization:`Bearer ${token}`
            }
        }
        requireAuth(req,res,next);
        expect(next).toHaveBeenCalledTimes(1);
        
    })

})