# Biblioteca de templates da GDS Frame

Modelos de sites e landing pages em HTML, CSS e JavaScript, sem build, publicados em <https://demos.gds-frame.com/>.

| Pasta | Ramo |
| --- | --- |
| `odonto/` | Odontologia |
| `fisio/` | Fisioterapia |
| `cabana/` | Hospedagem |
| `turismo/` | Agência de viagens |
| `restaurante/` | Hamburgueria |
| `chinesa/` | Restaurante chinês |
| `loja/` | Loja |
| `barbearia/` | Barbearia |
| `petshop/` | Pet shop |
| `celulares/` | Assistência técnica |
| `walkin/` | Walk-in: academia, barbearia, residencial, casa de chá, galeria e padaria |

## Acrescentar um template

1. Criar uma pasta com um `index.html` e usar só caminhos relativos.
2. Trocar nomes, endereços, telefones, e-mails, redes, mapas, logotipos, registros e depoimentos por fictícios. Telefone em link: `5500000000000`; e-mail: `@example.com`. Conferir as fotos: nome ou marca desenhados nelas não passam pelo verificador.
3. Em cada página, `<meta name="robots" content="noindex, nofollow">` e um aviso visível com o atributo `data-demo-aviso`.
4. Sem formulários nem envio de dados. O conteúdo aparece mesmo sem JavaScript. Chaves de `localStorage` começam por `gds-<pasta>-`.
5. Acrescentar o cartão em `index.html` e a linha na tabela acima.
6. Rodar `node --test` e `node verificar.mjs <arquivo-de-termos>` antes de publicar. A lista de termos reais fica **fora** do repositório; uma linha `@pasta/ termo` libera um termo só dentro daquela pasta.

Dados de negócios ou pessoas reais não entram, nem no histórico do git.

## Modelos walk-in

`walkin/` guarda seis páginas recriadas a partir dos exemplos abertos da MotionSites (MIT, filmes e fotos incluídos; créditos em cada `assets/CREDITS.txt`). Diferenças em relação às regras acima:

- O filme é lido por `fetch` num worker. O verificador aceita `fetch(` só em HTML com CSP `connect-src 'self'`, que impede o envio para qualquer outro domínio. `<form>`, `XMLHttpRequest` e `sendBeacon` continuam barrados.
- As bibliotecas (mp4box, lenis, three) ficam em `walkin/vendor/`, copiadas do npm sem mudança; o verificador só as aceita com o sha256 da versão publicada.
- Cada filme tem de 6 a 18 MB; a pasta inteira passa de 180 MB.

## Ver no computador

```
python -m http.server 8765
```
