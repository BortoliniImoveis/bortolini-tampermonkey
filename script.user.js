// ==UserScript==
// @name         CARDS COM CORES LOCACAO
// @namespace    http://tampermonkey.net/
// @version      1.0.3
// @description  try to take over the world!
// @author       Luiz Vanzo
// @match        https://bortoliniimoveis.bitrix24.com.br/crm/deal/kanban/category/51/
// @icon         https://www.google.com/s2/favicons?sz=64&domain=bitrix24.com.br
// @grant        none
// @downloadURL  https://raw.githubusercontent.com/BortoliniImoveis/locacao-tampermonkey/main/script.user.js
// @updateURL    https://raw.githubusercontent.com/BortoliniImoveis/locacao-tampermonkey/main/script.user.js
// ==/UserScript==

(function () {
    'use strict';

    // etapas cuja cor vem de outro campo (ID da etapa -> campo e cores por valor)
    const REGRAS_POR_ETAPA = {
        "C117:UC_64GVN5": { // Pendências
            campo: "10. Status da Análise do Contrato",
            cores: {
                "PENDÊNCIA": "#FFC107",
                "CADASTRO REPROVADO": "#F44336",
                "PENDÊNCIA COMERCIAL": "#FF9800"
            }
        }
    };

    function lerCampo(card, campo) {

        let valor = "";

        card.querySelectorAll(".crm-kanban-item-fields-item").forEach(f => {

            const title = f.querySelector(".crm-kanban-item-fields-item-title-text");
            const value = f.querySelector(".crm-kanban-item-fields-item-value");

            if (!title || !value) return;

            if (title.innerText.includes(campo)) {
                valor = value.innerText.trim().toUpperCase();
            }

        });

        return valor;

    }

    function aplicarCores() {

        document.querySelectorAll(".crm-kanban-item").forEach(card => {

            const etapa = card.closest(".main-kanban-column-body")?.dataset.id;
            const regra = REGRAS_POR_ETAPA[etapa];

            if (regra) {
                const valor = lerCampo(card, regra.campo);
                card.style.backgroundColor = regra.cores[valor] || "";
                return;
            }

            const status = lerCampo(card, "Status do Atendimento");

            if (!status) card.style.backgroundColor = "";

            if (status.includes("❌AGUARDANDO RETORNO❌")) {
                card.style.backgroundColor = "#ffb3b3"; // vermelho claro
            }

            else if (status.includes("EM ATENDIMENTO")) {
                card.style.backgroundColor = "#b3f2cc";
            }

            else if (status.includes("CHAMAR NOVAMENTE")) {
                card.style.backgroundColor = "#b3d9ff"; // azul claro
            }

            else if (status.includes("DESOCUPAÇÃO")) {
                card.style.backgroundColor = "#b390cc"; // roxo
            }

            else if (status.includes("CADÊNCIA")) {
                card.style.backgroundColor = "#fff3b3"; // amarelo pastel
            }

            else {
                card.style.backgroundColor = ""; // cor padrão
            }

        });

    }

    // roda inicial
    setTimeout(aplicarCores, 2000);

    // observa mudanças do Kanban (Bitrix SPA)
    const observer = new MutationObserver(aplicarCores);
    observer.observe(document.body, {
        childList: true,
        subtree: true
    });

})();
