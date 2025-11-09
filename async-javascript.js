// Sistema de sincronizacion de datos con multiples APIs
const log = (mensaje) => console.log(`[${new Date().toLocaleTimeString()}] ${mensaje}`);

// Simulacion de APIs
const apis = {
  usuarios: () => new Promise((resolve, reject) => {
    setTimeout(() => {
      Math.random() > 0.2 
        ? resolve([{ id: 1, nombre: "Ana" }, { id: 2, nombre: "Carlos" }])
        : reject(new Error("Error API usuarios"));
    }, 500);
  }),

  productos: () => new Promise((resolve, reject) => {
    setTimeout(() => {
      Math.random() > 0.2
        ? resolve([{ id: 1, nombre: "Laptop" }, { id: 2, nombre: "Mouse" }])
        : reject(new Error("Error API productos"));
    }, 700);
  }),

  ventas: () => new Promise((resolve, reject) => {
    setTimeout(() => {
      Math.random() > 0.2
        ? resolve([{ id: 1, monto: 1500 }, { id: 2, monto: 50 }])
        : reject(new Error("Error API ventas"));
    }, 600);
  })
};

// Simular guardado local
const baseDatosLocal = {
  datos: {},  
  guardar(clave, datos) {
    return new Promise((resolve) => {
      setTimeout(() => {
        this.datos[clave] = datos;
        log(`Guardado ${clave}: ${datos.length} registros`);
        resolve(true);
      }, 200);
    });
  },
  obtener(clave) {
    return this.datos[clave] || null;
  }
};

// Helper para timeout
function conTimeout(promesa, ms) {
  return Promise.race([
    promesa,
    new Promise((_, reject) => 
      setTimeout(() => reject(new Error("Timeout excedido")), ms)
    )
  ]);
}

// Reintentos automaticos
async function conReintentos(fn, intentosMax = 3, retraso = 1000) {
  for (let i = 1; i <= intentosMax; i++) {
    try {
      log(`Intento ${i}/${intentosMax}`);
      return await fn();
    } catch (error) {
      if (i === intentosMax) {
        throw error;
      }
      log(`Error: ${error.message}. Reintentando en ${retraso}ms...`);
      await new Promise(resolve => setTimeout(resolve, retraso));
    }
  }
}

// IMPLEMENTACION 1: ASYNC/AWAIT
async function sincronizarConAsyncAwait() {
  log("=== SINCRONIZACION CON ASYNC/AWAIT ===");
  const inicio = Date.now();
  const resultados = { exito: [], fallidos: [] };

  try {
    const apiNames = Object.keys(apis);
    
    for (const nombre of apiNames) {
      try {
        log(`Descargando ${nombre}...`);
        
        const datos = await conReintentos(
          () => conTimeout(apis[nombre](), 2000),
          3,
          1000
        );
        
        await baseDatosLocal.guardar(nombre, datos);
        resultados.exito.push(nombre);
        
      } catch (error) {
        log(`Error final en ${nombre}: ${error.message}`);
        resultados.fallidos.push({ api: nombre, error: error.message });
      }
    }
    const duracion = Date.now() - inicio;
    log(`Completado en ${duracion}ms`);
    log(`Exito: ${resultados.exito.length}, Fallidos: ${resultados.fallidos.length}`);
    
    return resultados;

  } catch (error) {
    log(`Error critico: ${error.message}`);
    return resultados;
  }
}

// IMPLEMENTACION 2: PROMISES
function sincronizarConPromises() {
  log("\n=== SINCRONIZACION CON PROMISES ===");
  const inicio = Date.now();
  const resultados = { exito: [], fallidos: [] };
  const apiNames = Object.keys(apis);
  
  return apiNames.reduce((promesaAnterior, nombre) => {
    return promesaAnterior.then(() => {
      log(`Descargando ${nombre}...`);
      
      return conReintentos(() => conTimeout(apis[nombre](), 2000), 3, 1000)
        .then(datos => baseDatosLocal.guardar(nombre, datos))
        .then(() => {
          resultados.exito.push(nombre);
        })
        .catch(error => {
          log(`Error final en ${nombre}: ${error.message}`);
          resultados.fallidos.push({ api: nombre, error: error.message });
        });
    });
  }, Promise.resolve())
    .then(() => {
      const duracion = Date.now() - inicio;
      log(`Completado en ${duracion}ms`);
      log(`Exito: ${resultados.exito.length}, Fallidos: ${resultados.fallidos.length}`);
      return resultados;
    });
}

// IMPLEMENTACION 3: CALLBACKS
function sincronizarConCallbacks(callback) {
  log("\n=== SINCRONIZACION CON CALLBACKS ===");
  const inicio = Date.now();
  const resultados = { exito: [], fallidos: [] };
  const apiNames = Object.keys(apis);
  let indice = 0;

  function procesarSiguiente() {
    if (indice >= apiNames.length) {
      const duracion = Date.now() - inicio;
      log(`Completado en ${duracion}ms`);
      log(`Exito: ${resultados.exito.length}, Fallidos: ${resultados.fallidos.length}`);
      callback(null, resultados);
      return;
    }

    const nombre = apiNames[indice];
    log(`Descargando ${nombre}...`);
    indice++;

    let intentos = 0;
    const maxIntentos = 3;

    function intentar() {
      intentos++;
      log(`Intento ${intentos}/${maxIntentos}`);

      apis[nombre]()
        .then(datos => {
          baseDatosLocal.guardar(nombre, datos)
            .then(() => {
              resultados.exito.push(nombre);
              procesarSiguiente();
            });
        })
        .catch(error => {
          if (intentos < maxIntentos) {
            log(`Error: ${error.message}. Reintentando....`);
            setTimeout(intentar, 1000);
          } else {
            log(`Error final en ${nombre}: ${error.message}`);
            resultados.fallidos.push({ api: nombre, error: error.message });
            procesarSiguiente();
          }
        });
    }

    intentar();
  }

  procesarSiguiente();
}

// EJECUCION DE DEMOSTRACIONES
async function ejecutarDemostraciones() {
  console.log("=== SISTEMA DE SINCRONIZACION DE DATOS===\n");

  // 1. Async/Await
  await sincronizarConAsyncAwait();
  await new Promise(resolve => setTimeout(resolve, 1000));
  // 2. Promises
  await sincronizarConPromises();
  await new Promise(resolve => setTimeout(resolve, 1000));
  // 3. Callbacks
  await new Promise((resolve) => {
    sincronizarConCallbacks((error, resultado) => {
      resolve(resultado);
    });
  });
  await new Promise(resolve => setTimeout(resolve, 1000));
  // Mostrar datos guardados
  console.log("\n=== DATOS GUARDADOS LOCALMENTE===");
  Object.entries(baseDatosLocal.datos).forEach(([clave, valor]) => {
    console.log(`${clave}: ${valor.length} registros`);
  });
  console.log("\n=== COMPARACION===");
}
ejecutarDemostraciones().then(() => {
  console.log("\n=== DEMOSTRACION COMPLETADA ===");
});
