# Biblioteca de templates da GDS Frame

Modelos de sites e landing pages em HTML, CSS e JavaScript, sem build, publicados no GitHub Pages.

| Pasta | Ramo |
| --- | --- |
| `odonto/` | Odontologia |
| `fisio/` | Fisioterapia |
| `cabana/` | Hospedagem |

## Acrescentar um template

1. Criar uma pasta com um `index.html` e usar só caminhos relativos.
2. Trocar nomes, endereços, telefones, e-mails, redes, mapas, registros e depoimentos por fictícios. Telefone em link: `5500000000000`; e-mail: `@example.com`.
3. Em cada página, `<meta name="robots" content="noindex, nofollow">` e um aviso visível com o atributo `data-demo-aviso`.
4. Acrescentar o cartão em `index.html` e a linha na tabela acima.
5. Rodar `node verificar.mjs <arquivo-de-termos>` antes de publicar. A lista de termos reais fica **fora** do repositório.

Dados de negócios ou pessoas reais não entram, nem no histórico do git.

## Ver no computador

```
python -m http.server 8765
```
