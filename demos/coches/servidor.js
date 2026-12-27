/* Demo de Coches TOPE-GAMA. Es una web de clase sin parte de servidor: sus formularios
   apuntan a un datos.php que no llegó a existir, así que aquí se cuenta y se vuelve a la página. */
Demo.tira('Coches TOPE-GAMA', '');
Demo.formularios({
  'datos.php': ({ formulario }) => {
    formulario.reset();
    Demo.nota('Hasta aquí llega el proyecto: el formulario se valida con JavaScript, pero no hay servidor que lo reciba.');
  },
});