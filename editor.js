// Editor visual de regras (Blockly). Os blocos viram só dados: nada é executado como código.
const BASE = "https://cdn.jsdelivr.net/npm/blockly@11.2.1/";
const script = (src) =>
  new Promise((ok, erro) =>
    document.head.append(
      Object.assign(document.createElement("script"), { src, onload: ok, onerror: erro })
    )
  );

let pronto;

const GATILHOS = [
  ["publicar uma OC", "publicar"],
  ["comentar", "comentar"],
  ["ganhar um seguidor", "seguidor"],
  ["entrar na conta", "entrar"],
  ["atualizar o perfil", "perfil"],
  ["favoritar uma OC", "favoritar"]
];
const METRICAS = [
  ["fichas salvas", "fichas"],
  ["OCs publicadas", "publicadas"],
  ["seguidores", "seguidores"],
  ["comentários feitos", "comentarios"],
  ["dias de conta", "dias"],
  ["OCs favoritadas", "favoritas"],
  ["conquistas", "conquistas"],
  ["bandeiras no perfil", "bandeiras"],
  ["letras na bio", "bio"],
  ["coleções criadas", "colecoes"],
  ["pastas criadas", "pastas"]
];
const OPS = [
  ["pelo menos", "min"],
  ["exatamente", "igual"],
  ["no máximo", "max"]
];

const TEM = [["foto de perfil", "foto"], ["banner", "banner"], ["nome @", "handle"], ["bio", "bio"], ["pronomes", "pronomes"], ["cargo de moderador", "moderador"]];
const MESES = [["janeiro", "1"], ["fevereiro", "2"], ["março", "3"], ["abril", "4"], ["maio", "5"], ["junho", "6"], ["julho", "7"], ["agosto", "8"], ["setembro", "9"], ["outubro", "10"], ["novembro", "11"], ["dezembro", "12"]];
let conquistas = [["(nenhuma)", ""]];
const escolha = () => new Blockly.FieldDropdown(() => conquistas);

function definirExtras() {
  const dia = (name) => ({ type: "field_number", name, value: 1, min: 1, max: 31, precision: 1 });
  const mes = (name) => ({ type: "field_dropdown", name, options: MESES });
  const acao = { previousStatement: null, nextStatement: null, colour: 20 };
  Blockly.defineBlocksWithJsonArray([
    { type: "tem", message0: "tiver %1", args0: [{ type: "field_dropdown", name: "K", options: TEM }], output: "Boolean", colour: 260 },
    { type: "nao", message0: "NÃO %1", args0: [{ type: "input_value", name: "A", check: "Boolean" }], output: "Boolean", colour: 120 },
    { type: "periodo", message0: "hoje estiver entre %1 de %2 e %3 de %4", args0: [dia("D1"), mes("M1"), dia("D2"), mes("M2")], output: "Boolean", colour: 330 },
    { type: "acao_msg", message0: "mostrar a mensagem %1", args0: [{ type: "field_input", name: "T", text: "Parabéns!" }], ...acao }
  ]);
  const comLista = (texto, colour, saida) => ({ init() {
    this.appendDummyInput().appendField(texto).appendField(escolha(), "ID");
    if (saida) this.setOutput(true, "Boolean");
    else { this.setPreviousStatement(true); this.setNextStatement(true); }
    this.setColour(colour);
  } });
  Blockly.Blocks.conq = comLista("tiver a conquista", 290, true);
  Blockly.Blocks.acao_dar = comLista("dar também", 20);
  Blockly.Blocks.acao_tirar = comLista("retirar", 0);
}

function definirFluxo() {
  const passo = { previousStatement: null, nextStatement: null };
  const se = { message0: "se %1 então", args0: [{ type: "input_value", name: "C", check: "Boolean" }], message1: "%1", args1: [{ type: "input_statement", name: "ENTAO" }], colour: 40, ...passo };
  Blockly.defineBlocksWithJsonArray([
    ...GATILHOS.map(([nome, id]) => ({ type: "ev_" + id, message0: "quando a pessoa " + nome, nextStatement: null, colour: 50 })),
    { type: "se", ...se },
    { type: "senao", ...se, message2: "senão %1", args2: [{ type: "input_statement", name: "SENAO" }] },
    { type: "acao_esta", message0: "dar esta conquista", colour: 20, ...passo }
  ]);
  tema = Blockly.Theme.defineTheme("oc", { base: Blockly.Themes.Classic, startHats: true });
}
let tema;

// blocos de datas: eventos que começam um script e condições equivalentes
const SEMANA = [["segunda", "1"], ["terça", "2"], ["quarta", "3"], ["quinta", "4"], ["sexta", "5"], ["sábado", "6"], ["domingo", "7"]];
const campoDia = { type: "field_number", name: "D", value: 25, min: 1, max: 31, precision: 1 };
const campoMes = { type: "field_dropdown", name: "M", options: MESES };
const campoAno = { type: "field_number", name: "A", value: new Date().getFullYear() + 1, min: 2020, max: 2100, precision: 1 };
const DATAS = {
  data: { texto: "o dia %1 de %2 de %3", args: [campoDia, campoMes, campoAno] },
  anual: { texto: "todo ano, o dia %1 de %2", args: [campoDia, campoMes] },
  semana: { texto: "o dia da semana %1", args: [{ type: "field_dropdown", name: "S", options: SEMANA }] },
  hora: { texto: "entre %1 e %2 horas", args: [{ type: "field_number", name: "H1", value: 0, min: 0, max: 23, precision: 1 }, { type: "field_number", name: "H2", value: 5, min: 0, max: 23, precision: 1 }] },
  apartir: { texto: "a partir de %1 de %2 de %3", args: [campoDia, campoMes, campoAno] },
  antes: { texto: "até %1 de %2 de %3", args: [campoDia, campoMes, campoAno] }
};

function definirDatas() {
  Blockly.defineBlocksWithJsonArray([
    { type: "ev_sempre", message0: "quando o site for aberto", nextStatement: null, colour: 50 },
    ...Object.entries(DATAS).flatMap(([id, d]) => [
      { type: "quando_" + id, message0: "quando for " + d.texto, args0: d.args, nextStatement: null, colour: 330 },
      { type: "e_" + id, message0: "hoje for " + d.texto, args0: d.args, output: "Boolean", colour: 330 }
    ]),
    { type: "e_criada", message0: "a conta foi criada até %1 de %2 de %3", args0: [campoDia, campoMes, campoAno], output: "Boolean", colour: 330 }
  ]);
}

function lerData(b, id) {
  const n = (campo) => Number(b.getFieldValue(campo));
  if (id === "anual") return { t: "periodo", de: n("M") * 100 + n("D"), ate: n("M") * 100 + n("D") };
  if (id === "semana") return { t: "semana", n: n("S") };
  if (id === "hora") return { t: "hora", de: n("H1"), ate: n("H2") };
  return { t: id, d: n("A") * 10000 + n("M") * 100 + n("D") };
}

const dataTexto = (d) => `${d % 100}/${Math.floor(d / 100) % 100}/${Math.floor(d / 10000)}`;

// lê uma pilha de blocos, de cima para baixo
function lerPassos(bloco, nivel = 0) {
  if (nivel > 6) throw new Error("A regra está complexa demais.");
  const passos = [];
  for (let b = bloco; b; b = b.getNextBlock()) {
    if (b.type === "se" || b.type === "senao") {
      passos.push({ t: "se", c: ler(b.getInputTargetBlock("C")), entao: lerPassos(b.getInputTargetBlock("ENTAO"), nivel + 1),
        senao: b.type === "senao" ? lerPassos(b.getInputTargetBlock("SENAO"), nivel + 1) : [] });
    } else if (b.type === "acao_esta") passos.push({ t: "esta" });
    else if (b.type === "acao_msg") passos.push({ t: "msg", texto: String(b.getFieldValue("T")).slice(0, 200) });
    else passos.push({ t: b.type === "acao_dar" ? "dar" : "tirar", id: b.getFieldValue("ID") });
  }
  return passos;
}

function lerScripts(ws) {
  const scripts = [];
  for (const topo of ws.getTopBlocks(true)) {
    if (topo.type.startsWith("quando_")) {
      const passos = lerPassos(topo.getNextBlock());
      if (passos.length) scripts.push({ gatilho: "sempre", passos: [{ t: "se", c: lerData(topo, topo.type.slice(7)), entao: passos, senao: [] }] });
    } else if (topo.type.startsWith("ev_")) scripts.push({ gatilho: topo.type.slice(3), passos: lerPassos(topo.getNextBlock()) });
    // regra feita na versão anterior
    else if (topo.type === "quando") scripts.push({ gatilho: topo.getFieldValue("GATILHO"),
      passos: [{ t: "se", c: ler(topo.getInputTargetBlock("SE")), entao: [{ t: "esta" }, ...lerPassos(topo.getInputTargetBlock("FACA"))], senao: [] }] });
  }
  if (!scripts.some((s) => s.passos.length)) throw new Error("Comece com um bloco de Eventos e encaixe algo embaixo dele.");
  return scripts;
}

function definir() {
  Blockly.defineBlocksWithJsonArray([
    {
      type: "quando",
      message0: "QUANDO a pessoa %1",
      args0: [{ type: "field_dropdown", name: "GATILHO", options: GATILHOS }],
      message1: "SE %1",
      args1: [{ type: "input_value", name: "SE", check: "Boolean" }],
      message2: "DAR esta conquista",
      message3: "E TAMBÉM %1",
      args3: [{ type: "input_statement", name: "FACA" }],
      colour: 45
    },
    {
      type: "metrica",
      message0: "tiver %1 %2 %3",
      args0: [
        { type: "field_dropdown", name: "OP", options: OPS },
        { type: "field_number", name: "V", value: 1, min: 0, max: 1e6, precision: 1 },
        { type: "field_dropdown", name: "M", options: METRICAS }
      ],
      output: "Boolean",
      colour: 210
    },
    {
      type: "logica",
      message0: "%1 %2 %3",
      args0: [
        { type: "input_value", name: "A", check: "Boolean" },
        { type: "field_dropdown", name: "L", options: [["E", "e"], ["OU", "ou"]] },
        { type: "input_value", name: "B", check: "Boolean" }
      ],
      output: "Boolean",
      colour: 120
    }
  ]);
}

function ler(bloco, nivel = 0) {
  if (!bloco) throw new Error("Há um espaço vazio nos blocos.");
  if (bloco.type.startsWith("e_")) return lerData(bloco, bloco.type.slice(2));
  if (nivel > 6) throw new Error("A regra está complexa demais.");
  if (bloco.type === "tem") return { t: "tem", k: bloco.getFieldValue("K") };
  if (bloco.type === "conq") return { t: "conq", id: bloco.getFieldValue("ID") };
  if (bloco.type === "nao") return { t: "nao", a: ler(bloco.getInputTargetBlock("A"), nivel + 1) };
  if (bloco.type === "periodo") {
    const data = (d, m) => Number(bloco.getFieldValue(m)) * 100 + Number(bloco.getFieldValue(d));
    return { t: "periodo", de: data("D1", "M1"), ate: data("D2", "M2") };
  }
  if (bloco.type === "metrica") {
    return {
      m: bloco.getFieldValue("M"),
      op: bloco.getFieldValue("OP"),
      v: Number(bloco.getFieldValue("V"))
    };
  }
  return {
    l: bloco.getFieldValue("L"),
    a: ler(bloco.getInputTargetBlock("A"), nivel + 1),
    b: ler(bloco.getInputTargetBlock("B"), nivel + 1)
  };
}

const nomeDe = (lista, valor) => lista.find(([, v]) => v === valor)?.[0] || valor;
const titulo = (id) => nomeDe(conquistas, id);
const diaMes = (n) => `${n % 100}/${Math.floor(n / 100)}`;
const frase = (c) => {
  if (c.t === "data") return `hoje for ${dataTexto(c.d)}`;
  if (c.t === "apartir") return `já for ${dataTexto(c.d)} ou depois`;
  if (c.t === "antes") return `ainda não tiver passado de ${dataTexto(c.d)}`;
  if (c.t === "criada") return `a conta for de até ${dataTexto(c.d)}`;
  if (c.t === "semana") return `hoje for ${nomeDe(SEMANA, String(c.n))}`;
  if (c.t === "hora") return `for entre ${c.de}h e ${c.ate}h`;
  if (c.m) return `tiver ${nomeDe(OPS, c.op)} ${c.v} ${nomeDe(METRICAS, c.m)}`;
  if (c.t === "tem") return `tiver ${nomeDe(TEM, c.k)}`;
  if (c.t === "conq") return `tiver a conquista ${titulo(c.id)}`;
  if (c.t === "nao") return `não (${frase(c.a)})`;
  if (c.t === "periodo") return `hoje estiver entre ${diaMes(c.de)} e ${diaMes(c.ate)}`;
  return `(${frase(c.a)} ${c.l.toUpperCase()} ${frase(c.b)})`;
};

const dizer = (p) => {
  if (p.t === "se") return `se ${frase(p.c)}: ${p.entao.map(dizer).join(", ") || "nada"}${p.senao.length ? `; senão: ${p.senao.map(dizer).join(", ")}` : ""}`;
  if (p.t === "esta") return "dar esta conquista";
  if (p.t === "msg") return `mostrar “${p.texto}”`;
  return `${p.t === "dar" ? "dar também" : "retirar"} ${titulo(p.id)}`;
};
export const descrever = (scripts) => scripts.map((s) => `${s.gatilho === "sempre" ? "Sempre que o site for aberto" : "Quando a pessoa " + nomeDe(GATILHOS, s.gatilho)}: ${s.passos.map(dizer).join(", ")}.`).join(" ");

export async function criarEditor(area, previa, itens = []) {
  conquistas = itens.length ? itens.map((i) => [i.nome, i.id]) : [["(nenhuma)", ""]];
  await (pronto ||= script(BASE + "blockly.min.js")
    .then(() => script(BASE + "msg/pt-br.js"))
    .then(definir)
    .then(definirExtras)
    .then(definirFluxo)
    .then(definirDatas)
    .catch((e) => {
      pronto = null;
      throw e;
    }));

  const div = Object.assign(document.createElement("div"), { className: "blocos" });
  area.replaceChildren(div);
  const bloco = (type, fields) => ({ kind: "block", type, ...(fields && { fields }) });
  const grupo = (name, colour, contents) => ({ name, colour, contents });
  // bloco pronto: o evento já vem com "dar esta conquista" encaixado
  const pronto_ = (type) => ({ ...bloco(type), next: { block: { type: "acao_esta" } } });
  const categorias = [
      grupo("Prontos", "160", [
        pronto_("ev_entrar"), pronto_("ev_publicar"), pronto_("ev_comentar"), pronto_("ev_seguidor"), pronto_("ev_favoritar"),
        pronto_("quando_anual"), pronto_("quando_data")
      ]),
      grupo("Eventos", "50", [...GATILHOS.map(([, id]) => bloco("ev_" + id)), bloco("ev_sempre")]),
      grupo("Datas", "330", [...Object.keys(DATAS).flatMap((id) => [bloco("quando_" + id), bloco("e_" + id)]), bloco("e_criada"), bloco("periodo")]),
      grupo("Controle", "40", [bloco("se"), bloco("senao")]),
      grupo("Números", "210", METRICAS.map(([, v]) => bloco("metrica", { M: v }))),
      grupo("Perfil", "260", TEM.map(([, v]) => bloco("tem", { K: v }))),
      grupo("Lógica", "120", [bloco("logica"), bloco("logica", { L: "ou" }), bloco("nao")]),
      grupo("Conquistas", "290", [bloco("conq")]),
      grupo("Ações", "20", [bloco("acao_esta"), bloco("acao_msg"), bloco("acao_dar"), bloco("acao_tirar")])
  ];
  const espaco = Blockly.Theme.defineTheme("universo", { base: Blockly.Themes.Classic, startHats: true,
    componentStyles: { workspaceBackgroundColour: "transparent", scrollbarColour: "#555", scrollbarOpacity: 0.4 } });
  const ws = Blockly.inject(div, { renderer: "zelos", theme: espaco, trashcan: true, sounds: false,
    move: { scrollbars: true, drag: true, wheel: true }, zoom: { controls: true, wheel: false, pinch: true, startScale: 0.75 } });
  const tamanho = new ResizeObserver(() => Blockly.svgResize(ws));
  tamanho.observe(div);

  // o texto de cada botão vem do próprio bloco
  const molde = new Blockly.Workspace();
  for (const c of categorias) for (const item of c.contents) {
    const b = Blockly.serialization.blocks.append({ type: item.type, fields: item.fields }, molde);
    item.rotulo = b.toString() + (item.next ? " → dar a conquista" : "");
  }
  molde.dispose();

  // coloca o bloco na tela; se houver um selecionado, já tenta encaixar nele
  const adicionar = ({ type, fields, next }) => {
    const alvo = Blockly.getSelected?.();
    const b = Blockly.serialization.blocks.append({ type, fields, next }, ws);
    const vaga = (tipo) => alvo?.inputList.find((i) => i.connection?.type === tipo && !i.connection.targetConnection)?.connection;
    let ligado = false;
    if (alvo && alvo !== b && alvo.workspace === ws) {
      const onde = b.outputConnection ? vaga(Blockly.ConnectionType.INPUT_VALUE)
        : b.previousConnection ? vaga(Blockly.ConnectionType.NEXT_STATEMENT) || alvo.nextConnection : null;
      if (onde) { onde.connect(b.outputConnection || b.previousConnection); ligado = true; }
    }
    if (!ligado) {
      const m = ws.getMetrics(), p = b.getRelativeToSurfaceXY(), desvio = (ws.getTopBlocks().length % 5) * 24;
      b.moveBy((m.viewLeft + 30) / ws.scale - p.x + desvio, (m.viewTop + 40) / ws.scale - p.y + desvio);
    }
    b.select();
  };

  const regra = () => ({ v: 2, json: JSON.stringify(lerScripts(ws)) });
  ws.addChangeListener(() => {
    try { previa.textContent = descrever(lerScripts(ws)); }
    catch (err) { previa.textContent = err.message || ""; }
  });

  const abrir = (salvo) => {
    ws.clear();
    if (salvo) return void Blockly.serialization.workspaces.load(JSON.parse(salvo), ws);
    // exemplo pronto: quando entrar, se tiver 1 ficha, dar esta conquista
    const novo = (type) => { const b = ws.newBlock(type); b.initSvg(); b.render(); return b; };
    const evento = novo("ev_entrar"), se = novo("se"), condicao = novo("metrica"), dar = novo("acao_esta");
    evento.nextConnection.connect(se.previousConnection);
    se.getInput("C").connection.connect(condicao.outputConnection);
    se.getInput("ENTAO").connection.connect(dar.previousConnection);
    evento.moveBy(20, 30);
  };

  abrir();

  return {
    regra,
    categorias,
    adicionar,
    abrir,
    salvar: () => JSON.stringify(Blockly.serialization.workspaces.save(ws)),
    fechar: () => { tamanho.disconnect(); ws.dispose(); }
  };
}
