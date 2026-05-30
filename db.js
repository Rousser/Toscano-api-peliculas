import { Sequelize, DataTypes } from "sequelize";
// import { Database } from "sqlite3";

// Paso 1: Conexión a SQLite
const db = new Sequelize({
 dialect: 'sqlite',
 storage: 'db.sqlite', // Nombre del archivo que se creará
 // logging: false // Opcional: para no saturar la consola con logs de SQL
});

const Usuarios = db.define('usuarios', {
    id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    email: { type: DataTypes.STRING, allowNull: false, unique: true},
    password: { type: DataTypes.STRING, allowNull: false, }
});

// Paso 2: Definir el modelo (como estara compuesta nuestra tabla)
const Peliculas = db.define('peliculas', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    titulo: {
        type: DataTypes.STRING,
        allowNull: false
    },
    director: {
        type: DataTypes.STRING,
        defaultValue: false,
        allowNull: true
    },
    duracion: {
        type: DataTypes.STRING,
        defaultValue: false,
        allowNull: true
    },
    puntaje: {
        type: DataTypes.FLOAT,
        defaultValue: 0.0
    },
    año: {
        type: DataTypes.INTEGER,
        defaultValue: true
    }
});

async function iniciarDb() {
    // 1. Sincronizr (crear tablas si no existen)
    await db.sync( {alter: true });
    const conteo = await Peliculas.count();

    if (conteo === 0) {
        await Peliculas.create({
            titulo: "Interestelar",
            director: "Christopher Nolan",
            duracion: "2h 49m",
            puntaje: 8.7,
            año: 2014
        });
        console.log("Base de datos vacia. Pelicula inicial ('Interestelar') creda con exito.")
    }
}

iniciarDb();

// Exportamos hacia server.js u otros archivos
export { Peliculas, Usuarios };