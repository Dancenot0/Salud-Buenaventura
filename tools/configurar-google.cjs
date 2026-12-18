const fs = require("node:fs");
const readline = require("node:readline/promises");
const cli = readline.createInterface({input:process.stdin,output:process.stdout});
(async()=>{
  const id=(await cli.question("ID publico de cliente web de Google: ")).trim();
  cli.close();
  if(!/^\d+-[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/.test(id)) {
    console.error("ID no valido. No introduzca secretos.");
    process.exitCode=1;
    return;
  }
  const actual=fs.existsSync(".env")?fs.readFileSync(".env","utf8"):"";
  const linea="GOOGLE_CLIENT_ID="+id;
  const patron=/^GOOGLE_CLIENT_ID=.*$/m;
  fs.writeFileSync(".env", patron.test(actual)?actual.replace(patron,linea):actual+"\n"+linea+"\n");
  console.log("Configuracion guardada. Reinicie Iniciar.cmd y abra http://localhost:3000");
})();
