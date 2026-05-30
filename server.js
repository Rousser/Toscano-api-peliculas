import express from 'express'
import jwt from 'jsonwebtoken'
import bcrypt from 'bcrypt'
import { Peliculas } from './db.js'
import { DATE } from 'sequelize'
import { Usuarios } from './db.js'

// Defino mi llave secreta
const SECRET_KEY = "LocalKey";
const port = 3000
const app = express()

//Middlewre para verificar el JWT
const verificarJWT = (req, res, next) => {
    // Los tokens se envian en el header 'Authorizaaation' con formato: Bearer TOKEN
    const headerAutomatico = req.headers['authorization'];
    const token = headerAutomatico && headerAutomatico.split(' ')[1]; // Separamos 'Bearer' del 'token'

    if (!token) {
        return res.status(401).json({ error: "Acceso denegado. Token no proporcionado." });
    }

    try {
        // Verificar si el token es valido o no haa expirado
        const verificado = jwt.verify(token, SECRET_KEY);
        req.usuario = verificado; // Me sirve para guardar los datos del usuario logueado en la peticion
        next();
    } catch (error) {
        res.status(403).json({ error: "Token invalido o expirado." });
    }
};

const logger = (req, res, next) => {
    console.log(`${new Date().toLocaleString()} - $ ${req.method} en ${req.url}`);
    next(); // Paraa que la peticion no se quede colgada.
};

const validarPeliculas = (req, res, next) => {
    const { titulo, director, duracion, puntaje, año } = req.body;

    if (!titulo || titulo.trim() === "") {
        return res.status(400).json({ error: "El campo 'titulo' es obligatorio." });  
    }

    if (puntaje !== undefined && typeof puntaje !== 'number') {
        return res.status(400).json({ error: "El campo 'puntaje' debe ser un numeeero decimal" });
    }

    if (año !== undefined && (!Number.isInteger(año) || año < 1800)) {
        return res.status(400).json({ error: "El campo 'año' debe ser un numero entero valido." })
    }

    if (director !== undefined && typeof director !== 'string') {
        return res.status(400).json({ error: "El campo 'director' debe er una cadena de texto." })
    }

    next();
}

app.use(logger)
app.use(express.json())

app.listen(port, () => {
    console.log('Server inicia en puerto: ', port)
})

// Endpoints para autenticacion
// 1. Registro de usuarios (crear cuentas)
app.post('/auth/registro', async (req, res) => {
    try {
        const { email, password } = req.body;

        // Encripto mi contraseña antes de guardarla
        const salt = await bcrypt.genSalt(10);
        const passwordEncriptada = await bcrypt.hash(password, salt);

        const nuevoUsuario = await Usuarios.create({
            email,
            password: passwordEncriptada
        });

        res.status(201).json({ mensaje: "Usuaario registrado con exito.", usuarioId: nuevoUsuario.id });
    } catch (error) {
        res.status(400).json({ error: "Error al resigrar usuario. Posible emaail duplicado." });
    }
});

// 2. Loggin (para obtener el Token)
app.post('/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        //Buscamo al usuario
        const usuario = await Usuarios.findOne({ where: { email } });
        if (!usuario) {
            return res.status(400).json({ error: "Credenciales incorrectas." });
        }

        // Aqui comparo la contraseña  enviada con laa encriptada en la Base de datos
        const passwordValida = await bcrypt.compare(password, usuario.password);
        if (!passwordValida) {
            res.status(400).json({ error: "Credenciales incorrectas." });
        }

        // Aqui creo y firmo mi JWT (que expirara en 1 hora)
        const token = jwt.sign(
            { id: usuario.id, email: usuario.email },
            SECRET_KEY,
            { expiresIn: '1h' }
        );

        res.json({ mensaje: "Login exitoso", token });
    } catch (error) {
        res.status(500).json({ error: "Error en el servidor durante el login." });
    }
});

// Endpoints de peliculasa
app.get('/peliculas', validarPeliculas, async (req, res) => {
    try {
        const resultado = await Peliculas.findAll();
        res.send(resultado);
    } catch (error) {
        res.status(500).send({ error: 'Error al obtener las peliculas' });
    }
})

app.put('/peliculas/:id', validarPeliculas, verificarJWT, async (req, res) => {
    try {
        const { id } = req.params;
        const body = req.body;
        
        const pelicula = await Peliculas.findByPk(id);
        if (!pelicula) {
            return res.status(404).send({ mensaje: 'Película no encontrada para actualizar' });
        }
        
        // Actualiza el registro con los nuevos datos
        await pelicula.update(body);
        res.json({
            mensaje: "Recurso actualizado con exito.",
            datos: pelicula
        });
    } catch (error) {
        res.status(400).send({ error: 'Error al actualizar la película con PUT' });
    }
})

app.post('/peliculas', validarPeliculas, verificarJWT, async (req, res) => {
    try {
        const body = req.body;
        const resultado = await Peliculas.create(body);
        res.status(201).json({
            mensaje: "Recurso agregado con exito.",
            datos: resultado
        });
    } catch (error) {
        res.status(400).send({ error: 'Error al crear la película' });
    }
})

app.patch('/peliculas/:id', validarPeliculas, verificarJWT, async (req, res) => {
    try {
        const { id } = req.params;
        const body = req.body;
        
        const pelicula = await Peliculas.findByPk(id);
        if (!pelicula) {
            return res.status(404).send({ mensaje: 'Película no encontrada' });
        }
        
        // Solo actualizará los campos que envíes en el JSON del body
        await pelicula.update(body);
        res.json({
            mensaje: "Recurso modificado con exito.",
            datos: pelicula
        });
    } catch (error) {
        res.status(400).send({ error: 'Error al actualizar la película con PATCH' });
    }
})

app.delete('/peliculas/:id', verificarJWT, async (req, res) => {
    try {
        const { id } = req.params;
        const pelicula = await Peliculas.findByPk(id);
        
        if (!pelicula) {
            return res.status(404).send({ mensaje: 'Película no encontrada' });
        }
        
        await pelicula.destroy(); // Elimina el registro de la base de datos
        res.send({ mensaje: 'Película eliminada correctamente' });
    } catch (error) {
        res.status(500).send({ error: 'Error al eliminar la película' });
    }
})
// npm install --save-dev nodemon
// Ejecutar npx nodemon server.js para correr el servidor local y probarlo en postman