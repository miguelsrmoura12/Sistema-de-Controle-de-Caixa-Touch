// Gera dist/estoque-touch.html: um único arquivo com CSS e JS embutidos (abre com duplo clique).
import fs from 'node:fs';
const r=f=>fs.readFileSync(f,'utf8');
let h=r('index.html');
h=h.replace('<link rel="stylesheet" href="css/style.css">',()=>'<style>\n'+r('css/style.css')+'</style>');
h=h.replace(/(<script src="js\/[a-z]+\.js"><\/script>\n?)+/,()=>'<script>\n'+['dados','regras','telas','eventos'].map(n=>r('js/'+n+'.js')).join('')+'</script>');
fs.mkdirSync('dist',{recursive:true});fs.writeFileSync('dist/estoque-touch.html',h);
console.log('Gerado dist/estoque-touch.html');
