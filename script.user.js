// ==UserScript==
// @name         CARDS CORES GERAL
// @namespace    http://tampermonkey.net/
// @version      1.0.12
// @description  try to take over the world!
// @author       Luiz Vanzo, Iago Alencar
// @match        https://bortoliniimoveis.bitrix24.com.br/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=bitrix24.com.br
// @grant        none
// @updateURL    https://raw.githubusercontent.com/BortoliniImoveis/bortolini-tampermonkey/main/script.user.js
// @downloadURL  https://raw.githubusercontent.com/BortoliniImoveis/bortolini-tampermonkey/main/script.user.js
// ==/UserScript==
/* eslint-disable no-multi-spaces */
(function () {
    'use strict';

    // ===== MAPPER: entidade:funil -> função de cores =====
    const PIPES = {
        'deal:1':  pipeCaptacaoVendas,
        'deal:43': pipeVendas,
        'deal:71': pipeCaptacaoLocacao,
        'deal:117': pipeLocacao,
        'lead':    pipeLeads,
        'spa:1140': pipeChamadosMarketing,
    };

    // ===== NEGÓCIOS - FUNIL 1 - CAPTAÇÃO VENDAS =====
    // Tempo desde a (última) entrada na etapa EM CAPTAÇÃO, valendo em qualquer etapa.
    // O reset ao reentrar vem do próprio campo: o BP sobrescreve a data a cada entrada.
    const CAPTACAO_VENDAS_CAMPO_ENTRADA = '13. Etapa [EM CAPTAÇÃO]';

    function pipeCaptacaoVendas(card) {
        const entrada = parseData(getCampo(card, CAPTACAO_VENDAS_CAMPO_ENTRADA));
        if (!entrada) {
            colorir(card, '');
            return;
        }

        const dias = (Date.now() - entrada.getTime()) / 86400000;
        if (dias > 3) {
            colorir(card, '#ffc9c9'); // vermelho pastel
        } else if (dias >= 1.5) {
            colorir(card, '#fff3b3'); // amarelo pastel
        } else {
            colorir(card, '');
        }
    }

    // ===== NEGÓCIOS - FUNIL 43 - VENDAS =====
    // Dias sem atualização (campo "Modificado em"), só nas 2 primeiras etapas.
    const VENDAS_ETAPAS = [
        'C43:NEW',               // ATENDIMENTO
        'C43:PREPAYMENT_INVOIC', // PRIMEIRA VISITA AGENDADA
    ];

    function pipeVendas(card) {
        if (!VENDAS_ETAPAS.includes(getEtapa(card))) {
            colorir(card, '');
            return;
        }

        const modificado = parseData(getCampo(card, 'Modificado em'));
        if (!modificado) {
            colorir(card, '');
            return;
        }

        const dias = (Date.now() - modificado.getTime()) / 86400000;
        if (dias >= 30) {
            colorir(card, '#ffc9c9'); // vermelho pastel
        } else if (dias > 7) {
            colorir(card, '#ffd8a8'); // laranja pastel
        } else if (dias >= 5) {
            colorir(card, '#fff3b3'); // amarelo pastel
        } else {
            colorir(card, '');
        }
    }

    // ===== NEGÓCIOS - FUNIL 71 - CAPTAÇÃO LOCAÇÃO =====
    function pipeCaptacaoLocacao(card) {
        const status = getCampo(card, 'Status do Atendimento');

        if (status.includes('FOTOS PENDENTES')) {
            colorir(card, '#fff3b3'); // amarelo pastel
        } else {
            colorir(card, '');
        }
    }

    // ===== NEGÓCIOS - FUNIL 51 - LOCAÇÃO =====
    // Etapas cuja cor vem de outro campo (ID da etapa -> campo e cores por valor exato)
    const LOCACAO_REGRAS_POR_ETAPA = {
        'C117:UC_64GVN5': { // Pendências
            campo: '10. Status da Análise do Contrato',
            cores: {
                'PENDÊNCIA': '#FFC107',
                'CADASTRO REPROVADO': '#F44336',
                'PENDÊNCIA COMERCIAL': '#FF9800',
            },
        },
    };

    // Status do Atendimento -> cor (a primeira que bater vence, então a ordem importa)
    const LOCACAO_CORES_STATUS = [
        ['AGUARDANDO RETORNO', '#ffb3b3'], // vermelho claro
        ['EM ATENDIMENTO',    '#b3f2cc'], // verde claro
        ['CHAMAR NOVAMENTE',   '#b3d9ff'], // azul claro
        ['DESOCUPAÇÃO',        '#b390cc'], // roxo
        ['CADÊNCIA',           '#fff3b3'], // amarelo pastel
    ];

    function pipeLocacao(card) {
        const regra = LOCACAO_REGRAS_POR_ETAPA[getEtapa(card)];
        if (regra) {
            const valor = getCampo(card, regra.campo);
            colorir(card, regra.cores[valor] || '');
            return;
        }

        const status = getCampo(card, 'Status do Atendimento');
        colorir(card, corPorTexto(status, LOCACAO_CORES_STATUS));
    }

    // ===== LEADS =====
    const LEADS_CORES_STATUS = [
        ['AGUARDANDO RETORNO', '#ffb3b3'], // vermelho claro
        ['EM ATENDIMENTO',     '#b3f2cc'], // verde claro
        ['CHAMAR NOVAMENTE',   '#b3d9ff'], // azul claro
        ['DESOCUPAÇÃO',        '#b390cc'], // roxo
        ['AGUARDANDO IMÓVEL',  '#d9b3ff'], // roxo claro
        ['CADÊNCIA',           '#fff3b3'], // amarelo pastel
    ];

    // Leads de VENDA: SLA por etapa, em minutos desde "Modificado em".
    // [trecho do título da coluna, limite amarelo, limite vermelho]
    // < amarelo = verde | amarelo até < vermelho = amarelo | >= vermelho = vermelho
    const LEADS_VENDA_SLA = [
        ['NOVO LEAD',            5,  15],
        ['TENTATIVA DE CONTATO', 120, 180],
        ['EM ATENDIMENTO',       30, 180],
        ['CADÊNCIA DO SDR',      120, 300], // 1ª e 2ª Cadência do SDR
    ];

    function pipeLeads(card) {
        if (getCampo(card, 'Tipo do Lead').includes('VENDA')) {
            pipeLeadsVenda(card);
            return;
        }

        const status = getCampo(card, 'Status do Atendimento');
        colorir(card, corPorTexto(status, LEADS_CORES_STATUS));
    }

    function pipeLeadsVenda(card) {
        const titulo = getTituloEtapa(card);
        const sla = LEADS_VENDA_SLA.find(([nome]) => titulo.includes(nome));
        const modificado = parseData(getCampo(card, 'Modificado em'));
        if (!sla || !modificado) {
            colorir(card, '');
            return;
        }

        const [, amarelo, vermelho] = sla;
        const minutos = (Date.now() - modificado.getTime()) / 60000;
        if (minutos >= vermelho) {
            colorir(card, '#ffc9c9'); // vermelho pastel
        } else if (minutos >= amarelo) {
            colorir(card, '#fff3b3'); // amarelo pastel
        } else {
            colorir(card, '#b3f2cc'); // verde claro
        }
    }

    // ===== SPA 1140 - CHAMADOS MARKETING =====
    // A cor vem do campo "[MKT] Termômetro da tarefa", que os BPs 3361 (ao alterar)
    // e 3397 (diário) calculam a partir da data de entrega final e da prioridade.
    // O campo precisa estar visível no card do kanban.
    const MARKETING_CORES_TERMOMETRO = [
        ['ATRASADA',          '#ffc9c9'], // vermelho pastel
        ['PRÓXIMO',           '#ffd8a8'], // laranja pastel
        ['NO PRAZO',          '#b3f2cc'], // verde claro
    ];

    function pipeChamadosMarketing(card) {
        const termometro = getCampo(card, 'Termômetro da tarefa');
        colorir(card, corPorTexto(termometro, MARKETING_CORES_TERMOMETRO));
    }

    // ===== HELPERS =====

    // Valor (em maiúsculas) do campo cujo título contém o texto informado
    // (comparação sem diferenciar maiúsculas/minúsculas)
    function getCampo(card, titulo) {
        const alvo = titulo.toUpperCase();
        const fields = card.querySelectorAll('.crm-kanban-item-fields-item');
        for (const f of fields) {
            const t = f.querySelector('.crm-kanban-item-fields-item-title-text');
            const v = f.querySelector('.crm-kanban-item-fields-item-value');
            if (t && v && t.innerText.toUpperCase().includes(alvo)) {
                return v.innerText.trim().toUpperCase();
            }
        }
        return '';
    }

    // ID da etapa (coluna) em que o card está
    function getEtapa(card) {
        return card.closest('.main-kanban-column-body')?.dataset.id || '';
    }

    // Título (em maiúsculas) da coluna em que o card está, ex.: "1. NOVO LEAD"
    function getTituloEtapa(card) {
        const coluna = card.closest('.main-kanban-column');
        const titulo = coluna?.querySelector('[data-testid^="crm-kanban-stage-title-"]');
        return titulo ? titulo.innerText.trim().toUpperCase() : '';
    }

    // Percorre uma lista [texto, cor] e devolve a cor do primeiro texto encontrado
    function corPorTexto(valor, lista) {
        if (!valor) return '';
        for (const [texto, cor] of lista) {
            if (valor.includes(texto)) return cor;
        }
        return '';
    }

    // Converte "10/11/2026 14:30:00", "10/11/2026 14:30" ou "10/11/2026" em Date
    // (sem hora = 00:00). Devolve null se não reconhecer.
    //
    // Também entende os formatos relativos que o Bitrix usa para datas recentes.
    // Como "hoje"/"ontem" não trazem hora, usa o MENOR tempo possível decorrido:
    //   "agora" / "N segundos atrás" -> agora
    //   "N minutos atrás" / "N horas atrás" -> agora - N
    //   "hoje"  -> agora - 3h (o Bitrix mostra "N horas atrás" até 2h)
    //   "ontem" -> 00:00 de hoje
    function parseData(texto) {
        const t = texto.toLowerCase();
        const agora = Date.now();

        const rel = t.match(/(\d+)\s*(segundo|minuto|hora)s?\s+atrás/);
        if (rel) {
            const mult = { segundo: 1000, minuto: 60000, hora: 3600000 }[rel[2]];
            return new Date(agora - rel[1] * mult);
        }
        if (/\bagora\b/.test(t)) return new Date(agora);
        if (/\bhoje\b/.test(t)) return new Date(agora - 3 * 3600000);
        if (/\bontem\b/.test(t)) {
            const d = new Date();
            d.setHours(0, 0, 0, 0);
            return d;
        }

        const m = texto.match(/(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\d{2}):(\d{2})(?::(\d{2}))?)?/);
        if (!m) return null;
        return new Date(+m[3], +m[2] - 1, +m[1], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0));
    }

    function colorir(card, cor) {
        if (card.style.backgroundColor !== cor) {
            card.style.backgroundColor = cor;
        }
    }

    // Descobre a entidade e o funil atuais pela URL
    function getPipeKey() {
        const path = location.pathname;

        // Leads (sem funis)
        if (/\/crm\/lead\/kanban\/?$/.test(path)) return 'lead';

        // Negócios com funil: /crm/deal/kanban/category/71/
        const m = path.match(/\/crm\/deal\/(?:kanban\/)?category\/(\d+)/);
        if (m) return 'deal:' + m[1];

        // Negócios no funil padrão
        if (/\/crm\/deal\/kanban\/?$/.test(path)) return 'deal:0';

        // SPAs (processos inteligentes): /crm/type/1140/kanban/ ou .../kanban/category/83/
        const spa = path.match(/\/crm\/type\/(\d+)\/kanban\b/);
        if (spa) return 'spa:' + spa[1];

        return null;
    }

    function aplicar() {
        const fn = PIPES[getPipeKey()];
        if (!fn) return;
        document.querySelectorAll('.crm-kanban-item').forEach(card => fn(card));
    }

    // ===== OBSERVER =====
    let timer;
    const observer = new MutationObserver(() => {
        clearTimeout(timer);
        timer = setTimeout(aplicar, 200);
    });
    observer.observe(document.body, { childList: true, subtree: true });

    aplicar();
})();
