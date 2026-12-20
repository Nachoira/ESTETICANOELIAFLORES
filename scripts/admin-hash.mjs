// Genera las variables de entorno del superadministrador. Pide la clave por consola, sin mostrarla.
// No toca la base de datos.
//   npm run admin:hash -- tuusuario "Tu Nombre"
import { randomBytes, scrypt } from "node:crypto";
import readline from "node:readline";

const [usuario, nombre = "Superadmin"] = process.argv.slice(2);
if (!usuario) {
  console.error('Uso: npm run admin:hash -- usuario "Nombre"');
  process.exit(1);
}

// Una sola interfaz para las dos preguntas; el eco de lo que se escribe queda apagado.
const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: Boolean(process.stdin.isTTY) });
rl._writeToOutput = () => {};
const lineas = rl[Symbol.asyncIterator]();
async function pedirClave(pregunta) {
  process.stdout.write(pregunta);
  const { value } = await lineas.next();
  process.stdout.write("\n");
  return value ?? "";
}
const clave = await pedirClave("Clave nueva (min. 10, letras y números): ");
const repetir = await pedirClave("Repetí la clave: ");
rl.close();
if (clave !== repetir) { console.error("Las claves no coinciden."); process.exit(1); }
if (clave.length < 10 || !/[a-zA-Z]/.test(clave) || !/[0-9]/.test(clave)) { console.error("La clave debe tener 10+ caracteres con letras y números."); process.exit(1); }

const salt = randomBytes(16);
const key = await new Promise((ok, mal) => scrypt(clave, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (e, k) => (e ? mal(e) : ok(k))));
// Se usa ":" y no "$" porque .env expande los "$" y rompería el hash.
const hash = `scrypt:16384:8:1:${salt.toString("base64")}:${key.toString("base64")}`;

console.log("\nCopiá estas líneas en .env.local (tu computadora) y en Vercel > Settings > Environment Variables:\n");
console.log(`SUPERADMIN_USER=${usuario.toLowerCase()}`);
console.log(`SUPERADMIN_NAME=${nombre}`);
console.log(`SUPERADMIN_HASH=${hash}`);
console.log("\nNo se guarda nada en la base de datos. Cambiar la clave = generar otro hash y reemplazar la variable.");
