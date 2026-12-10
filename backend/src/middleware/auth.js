import jwt from 'jsonwebtoken';
const requireAuth = (req, res, next) => {
  const header = req.headers.authorization;//Bearer token is sent in the authorization header of the request

  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Access denied. No token provided.' });
  }

  const token = header.split(" ")[1]; 

  try {
   
    req.user = jwt.verify(token, process.env.JWT_SECRET || "some-random-long-string");
    next();
  } catch (error) {
    res.status(401).json({ message: 'Invalid token.' });
  }
};

export default requireAuth;
