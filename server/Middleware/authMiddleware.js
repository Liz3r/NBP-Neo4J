import jwt from 'jsonwebtoken';

export function verifyToken(req, res, next) {

    const token = req.cookies['jwt'];
    if (!token) return res.status(401).send({ error: 'Access denied' });
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);
        req.userId = decoded.userId;
        next();
    }catch (error) {
        console.log(error);
        res.status(401).send({ error: 'Invalid token' });
    }
};

