import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import {
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  deleteDoc,
  collection
} from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";
import { ATELIER, SCRIPT_URL } from "./config.js";
import { auth, db, googleProvider } from "./firebase-init.js";
import { criarEditor } from "./editor.js";

// Helpers de UI
const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids.filter(Boolean));
  return n;
};
const aviso = (t) => {
  $("status").textContent = t;
};
const falhou = (e) => {
  console.error(e);
  aviso("Não deu certo. Tente novamente.");
};

// Login
$("atelier").href = ATELIER;
$("sso").onclick = () => {
  location.href = `${ATELIER}conta.html?voltar=${encodeURIComponent(location.pathname)}`;
};
$("google").onclick = () => signInWithPopup(auth, googleProvider).catch(falhou);
$("form").onsubmit = (e) => {
  e.preventDefault();
  signInWithEmailAndPassword(auth, $("email").value.trim(), $("senha").value).catch((err) => {
    console.error(err);
    aviso("E-mail ou senha incorretos.");
  });
};
$("ver").onchange = () => {
  $("senha").type = $("ver").checked ? "text" : "password";
};
$("sair").onclick = () => signOut(auth);

// Admin
const ICONES = ["★", "✦", "◆", "●", "▲", "♛", "♥\uFE0E", "✿", "⚑\uFE0E", "☾", "✎\uFE0E", "⚔\uFE0E"];
const NOMES_RARIDADE = { comum: "Comum", rara: "Rara", epica: "Épica", lendaria: "Lendária" };
const simbolo = (i) => (ICONES.includes(i) ? i : "★"); // ícones antigos viram estrela
let fecharEditor = null;
let timerEditor = null;

const limparAdmin = () => {
  if (timerEditor) {
    clearTimeout(timerEditor);
    timerEditor = null;
  }
  fecharEditor?.();
  fecharEditor = null;
  estudio?.remove();
  estudio = null;
  document.body.style.overflow = "";
  $("admin").replaceChildren();
};

let montagem = 0;
let estudio = null;
const DISQUETE = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 4h13l3 3v13H4zM8 4v5h8V4M7 20v-7h10v7"/></svg>';

// estúdio de criação: ocupa a tela inteira e é o foco para admins
async function painelAdmin(user, itens, recarregar) {
  const minha = ++montagem;
  const perfis = (await getDocs(collection(db, "perfis")).catch((e) => { console.error(e); return { docs: [] }; })).docs;
  if (minha !== montagem) return;
  const botao = (textContent, onclick, className = "btn-ghost") => el("button", { type: "button", textContent, onclick, className });
  const campo = (rotulo, input) => el("label", {}, rotulo, input);
  const nome = el("input", { maxLength: 60, required: true });
  const descricao = el("input", { maxLength: 200, required: true });
  const icone = el("select", {}, ...ICONES.map((i) => new Option(i)));
  const categoria = el("input", { maxLength: 30 });
  const raridade = el("select", {}, ...Object.entries(NOMES_RARIDADE).map(([v, t]) => new Option(t, v)));
  const pontos = el("input", { type: "number", min: 0, max: 1000, value: 10 });
  const secreta = el("input", { type: "checkbox" });
  const auto = el("input", { type: "checkbox", checked: true });
  const escolher = el("select", { ariaLabel: "Conquista em edição" });
  const listar = (id = "") => {
    escolher.replaceChildren(new Option("Nova conquista", ""), ...itens.map((i) => new Option(`${simbolo(i.icone)} ${i.nome}`, i.id)));
    escolher.value = id;
  };
  const area = el("div", { className: "ceu" });
  const previa = el("p", { className: "previa" });
  const recado = el("p", { className: "recado", role: "status" });
  const dizer = (t) => { recado.textContent = t; };
  const erro = (e) => { console.error(e); dizer("Não deu certo. Tente novamente."); };
  let editor;

  const preencher = () => {
    const i = itens.find((x) => x.id === escolher.value);
    nome.value = i?.nome || ""; descricao.value = i?.descricao || ""; icone.value = simbolo(i?.icone);
    categoria.value = i?.categoria || ""; raridade.value = i?.raridade || "comum"; pontos.value = i?.pontos ?? 10;
    secreta.checked = Boolean(i?.secreta); auto.checked = !i || Boolean(i.regra);
    apagar.hidden = !i;
    editor?.abrir(i?.blocos || "");
    dizer("");
  };

  // gaveta de blocos
  const abas = el("div", { className: "abas" });
  const blocos = el("div", { className: "pecas" });
  const gaveta = el("div", { className: "gaveta", hidden: true }, abas, blocos);
  const mostrarCategoria = (c) => {
    [...abas.children].forEach((a) => a.classList.toggle("ativa", a.textContent === c.name));
    blocos.replaceChildren(...c.contents.map((item) => {
      const peca = botao(item.rotulo, () => { editor.adicionar(item); gaveta.hidden = true; }, "peca");
      peca.style.setProperty("--cor", `hsl(${c.colour}, 45%, 45%)`);
      return peca;
    }));
  };

  // ficha de salvar
  const apagar = botao("Apagar conquista", async () => {
    if (!confirm("Apagar esta conquista? Ela some para todo mundo.")) return;
    try {
      await deleteDoc(doc(db, "conquistas", escolher.value));
      itens.splice(itens.findIndex((x) => x.id === escolher.value), 1);
      mudou = true; listar(); preencher(); folha.hidden = true; dizer("Conquista apagada.");
    } catch (e) { erro(e); }
  });
  const gravar = async (copia) => {
    const dados = { nome: nome.value.trim(), descricao: descricao.value.trim(), icone: icone.value, categoria: categoria.value.trim(),
      raridade: raridade.value, pontos: Number(pontos.value) || 0, secreta: secreta.checked, criadoEm: Date.now() };
    if (!dados.nome || !dados.descricao) return dizer("Preencha o nome e a descrição.");
    if (auto.checked) {
      try { dados.regra = editor.regra(); dados.blocos = editor.salvar(); } catch (e) { return dizer(e.message); }
      if (dados.blocos.length > 2e4) return dizer("A regra está grande demais.");
    }
    try {
      let id = copia ? "" : escolher.value;
      if (id) await setDoc(doc(db, "conquistas", id), dados);
      else id = (await addDoc(collection(db, "conquistas"), dados)).id;
      const n = itens.findIndex((x) => x.id === id);
      itens.splice(n < 0 ? itens.length : n, n < 0 ? 0 : 1, { id, ...dados });
      mudou = true; listar(id); apagar.hidden = false; folha.hidden = true; dizer("Conquista salva.");
    } catch (e) { erro(e); }
  };
  const pessoa = el("select", { ariaLabel: "Pessoa" }, ...perfis.map((d) =>
    new Option(d.data().handle ? `${d.data().nome} (@${d.data().handle})` : d.data().nome, d.id)));
  const entrega = (texto, dar) => botao(texto, async () => {
    const i = itens.find((x) => x.id === escolher.value);
    if (!i || !pessoa.value) return dizer("Salve a conquista antes de entregar.");
    try {
      const ref = doc(db, "usuarios", pessoa.value, "conquistas", i.id);
      if (dar) {
        await setDoc(ref, { em: Date.now(), por: user.uid });
        await setDoc(doc(db, "usuarios", pessoa.value, "avisos", `conq_${i.id}`),
          { tipo: "conquista", de: "", ref: i.nome, comentario: "", lido: false, criadoEm: Date.now() }).catch(console.warn);
      } else await deleteDoc(ref);
      mudou = true; dizer(dar ? "Entregue." : "Retirada.");
    } catch (e) { erro(e); }
  });
  const folha = el("div", { className: "folha", hidden: true },
    el("h2", { textContent: "Salvar conquista" }),
    campo("Nome", nome), campo("Descrição", descricao),
    el("div", { className: "par" }, campo("Ícone", icone), campo("Raridade", raridade)),
    el("div", { className: "par" }, campo("Categoria", categoria), campo("Pontos", pontos)),
    el("label", { className: "check" }, secreta, " Secreta"),
    el("label", { className: "check" }, auto, " Entregar sozinha pelos blocos"),
    previa,
    botao("Salvar", () => gravar(false), "btn-next"),
    botao("Salvar como cópia", () => gravar(true)),
    apagar,
    el("details", {}, el("summary", { textContent: "Entregar manualmente" }), pessoa, entrega("Entregar", true), entrega("Retirar", false)));

  const alternar = (quem) => {
    const abrir = quem.hidden;
    gaveta.hidden = folha.hidden = true;
    quem.hidden = !abrir;
  };
  const disquete = botao("", () => alternar(folha), "disquete");
  disquete.innerHTML = DISQUETE; // desenho fixo, sem dados de usuário
  disquete.ariaLabel = "Salvar conquista";
  let mudou = false;
  const sair = () => { estudio.hidden = true; document.body.style.overflow = ""; if (mudou) recarregar(user); };
  estudio = el("div", { className: "estudio", hidden: true },
    el("div", { className: "topo" }, botao("Minhas conquistas", sair), escolher),
    area, recado, gaveta, folha,
    el("div", { className: "barra" }, botao("Blocos", () => alternar(gaveta), "abrir-blocos"), disquete));
  document.body.append(estudio);
  listar();
  escolher.onchange = preencher;

  // o editor só abre quando a pessoa pede
  let iniciado = false;
  $("criar").onclick = async () => {
    estudio.hidden = false;
    document.body.style.overflow = "hidden";
    if (iniciado) return;
    iniciado = true;
    try {
      editor = await criarEditor(area, previa, itens);
      if (minha !== montagem) return editor.fechar();
      fecharEditor = editor.fechar;
      abas.replaceChildren(...editor.categorias.map((c) => botao(c.name, () => mostrarCategoria(c), "aba")));
      mostrarCategoria(editor.categorias[0]);
      preencher();
    } catch (e) {
      console.error(e);
      iniciado = false;
      dizer("O editor de blocos não carregou. Confira a internet ou o bloqueador de anúncios e recarregue.");
    }
  };
}

// App principal
async function carregar(user) {
  if ((await getDoc(doc(db, "banidos", user.uid))).exists()) {
    await signOut(auth);
    return aviso("Esta conta foi banida.");
  }

  // confere as regras automáticas antes de listar; se falhar, a tela abre igual
  let conferencia = "";
  if (!user.emailVerified) conferencia = "Verifique seu e-mail no OC Atelier para receber conquistas automáticas.";
  else {
    try {
      const resposta = await fetch(SCRIPT_URL, { method: "POST", body: JSON.stringify({ acao: "conquistas", t: await user.getIdToken(true) }), signal: AbortSignal.timeout(45000) });
      const r = await resposta.json();
      if (r.novas === undefined) conferencia = r.erro || "O script publicado está desatualizado.";
      else if (r.relatorio) {
        const nums = Object.entries(r.relatorio.numeros).map(([k, v]) => `${k}: ${v}`).join(", ");
        conferencia = [`Conferido (só admins veem): ${r.novas} nova(s).`, nums, ...r.relatorio.erros].filter(Boolean).join(" · ");
      }
    } catch (e) {
      console.warn(e);
      conferencia = "Não foi possível conferir as conquistas agora. Recarregue em instantes.";
    }
  }

  let bloqueado = false;
  const lista = (ref) =>
    getDocs(ref).catch((e) => {
      console.error(e);
      bloqueado = true;
      return { docs: [] };
    });

  const [perfil, todas, minhas, admin] = await Promise.all([
    getDoc(doc(db, "perfis", user.uid)),
    lista(collection(db, "conquistas")),
    lista(collection(db, "usuarios", user.uid, "conquistas")),
    getDoc(doc(db, "admins", user.uid))
  ]);

  if (!perfil.exists() && !admin.exists()) {
    $("quem").replaceChildren(
      el("a", {
        href: `${ATELIER}conta.html`,
        textContent: "Entre no OC Atelier uma vez para criar seu perfil"
      })
    );
    return aviso("");
  }

  $("quem").textContent = `${perfil.data()?.nome || user.email} · ${admin.exists() ? "Admin" : "Conta comum"}`;
  $("criar").hidden = !admin.exists();

  const ganhas = new Map(minhas.docs.map((d) => [d.id, d.data()]));
  const itens = todas.docs
    .map((d) => ({ id: d.id, ...d.data(), ganha: ganhas.get(d.id) }))
    .sort(
      (a, b) =>
        Boolean(b.ganha) - Boolean(a.ganha) || a.nome.localeCompare(b.nome, "pt-BR")
    );

  const tenho = itens.filter((c) => c.ganha);
  const pontos = tenho.reduce((t, c) => t + (c.pontos || 0), 0);
  $("resumo").replaceChildren(el("div", { className: "panel-card" },
    el("strong", { textContent: `${tenho.length} de ${itens.length} conquistas · ${pontos} pontos · Nível ${Math.floor(pontos / 100) + 1}` }),
    el("progress", { max: itens.length || 1, value: tenho.length })));
  const busca = el("input", { type: "search", className: "search", placeholder: "Buscar conquista", ariaLabel: "Buscar conquista" });
  const filtro = el("select", { ariaLabel: "Mostrar" }, ...["Todas", "Desbloqueadas", "Bloqueadas", ...new Set(itens.map((c) => c.categoria).filter(Boolean))].map((t) => new Option(t)));
  const cartoes = el("div");
  const desenhar = () => {
    const q = busca.value.trim().toLowerCase(), f = filtro.value;
    const vistos = itens.filter((c) => c.nome.toLowerCase().includes(q)
      && (f === "Todas" || (f === "Desbloqueadas" ? c.ganha : f === "Bloqueadas" ? !c.ganha : c.categoria === f)));
    cartoes.replaceChildren(...(vistos.length ? vistos.map((c) => {
      const oculta = c.secreta && !c.ganha && !admin.exists();
      const detalhe = [NOMES_RARIDADE[c.raridade] || "Comum", `${c.pontos || 0} pontos`, c.categoria,
        c.ganha ? `conquistada em ${new Date(c.ganha.em).toLocaleDateString("pt-BR")}` : "bloqueada"].filter(Boolean).join(" · ");
      return el("article", { className: `panel-card conq ${c.raridade || "comum"}${c.ganha ? "" : " falta"}` },
        el("span", { className: "icone", textContent: oculta ? "?" : simbolo(c.icone) }),
        el("div", {}, el("strong", { textContent: oculta ? "Conquista secreta" : c.nome }),
          el("p", { textContent: oculta ? "Desbloqueie para descobrir." : c.descricao }),
          c.ganha?.mensagem && el("p", { textContent: c.ganha.mensagem }),
          el("small", { className: "field-hint", textContent: detalhe })));
    }) : [el("p", { className: "empty-state", textContent: "Nenhuma conquista aqui." })]));
  };
  busca.oninput = filtro.onchange = desenhar;
  $("lista").replaceChildren(busca, filtro, cartoes);
  desenhar();

  limparAdmin();
  if (admin.exists()) await painelAdmin(user, itens, carregar);

  aviso(
    !bloqueado
      ? conferencia
      : admin.exists()
        ? "O Firebase recusou a leitura: publique o firestore.rules novo no console."
        : "Não foi possível carregar as conquistas."
  );
}

onAuthStateChanged(auth, (user) => {
  $("login").hidden = !!user;
  $("painel").hidden = !user;
  $("lista").replaceChildren();
  limparAdmin();
  $("criar").hidden = true;
  aviso(user ? "Carregando..." : "");
  if (user) carregar(user).catch(falhou);
});
// marca com um indicador giratório os textos de "Carregando..."
const ver = (no) => {
  const e = no.nodeType === 3 ? no.parentElement : no;
  if (e?.classList && !e.children.length) e.classList.toggle("carregando", /^(Carregando|Publicando|Conferindo|Salvando)/.test(e.textContent));
};
new MutationObserver((ms) => ms.forEach((m) => { ver(m.target); m.addedNodes.forEach(ver); }))
  .observe(document.body, { subtree: true, childList: true, characterData: true });
document.querySelectorAll("p, div, span").forEach(ver);
