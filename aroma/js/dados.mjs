// Produtos inventados, usados pela sacola e pelos filtros. As imagens são caminhos a partir de aroma/.
export const categorias = [{"slug":"perfumes-importados","label":"Perfumes Importados"},{"slug":"perfumes-arabe","label":"Perfumes Árabes"},{"slug":"perfumes-nicho","label":"Perfumes de Nicho"},{"slug":"cosmeticos","label":"Cosméticos"},{"slug":"skin-care","label":"Skin Care"}]
export const produtos = [
 {
  "id": "ex1",
  "slug": "noite-de-ambar",
  "name": "Noite de Âmbar",
  "brand": "Maison Exemplo",
  "category": "perfumes-importados",
  "line": "Oriental",
  "description": "Bergamota na abertura, jasmim no meio e uma resina de âmbar que passa a noite com você. O mais pedido da casa.",
  "price": 689,
  "available": true,
  "offerPrice": 589,
  "volumeMl": 100,
  "notes": {
   "saida": [
    "Bergamota"
   ],
   "coracao": [
    "Jasmim"
   ],
   "fundo": [
    "Âmbar",
    "Baunilha"
   ]
  },
  "images": [
   "img/frasco-ambar.webp",
   "img/memoria-ambar.webp"
  ]
 },
 {
  "id": "ex2",
  "slug": "brisa-clara",
  "name": "Brisa Clara",
  "brand": "Maison Exemplo",
  "category": "perfumes-importados",
  "line": "Cítrica",
  "description": "Limão espremido na hora, chá verde e cedro claro. Para reaplicar sem culpa no meio do dia.",
  "price": 359,
  "available": true,
  "volumeMl": 50,
  "images": [
   "img/frasco-brisa.webp",
   "img/memoria-brisa.webp"
  ],
  "notes": {
   "saida": [
    "Limão"
   ],
   "coracao": [
    "Chá verde"
   ],
   "fundo": [
    "Cedro"
   ]
  }
 },
 {
  "id": "ex3",
  "slug": "oud-do-deserto",
  "name": "Oud do Deserto",
  "brand": "Casa Modelo",
  "category": "perfumes-arabe",
  "line": "Amadeirada",
  "description": "Madeira de oud, açafrão e uma rosa escura no meio. Uma borrifada basta.",
  "price": 449,
  "available": true,
  "volumeMl": 100,
  "images": [
   "img/frasco-oud.webp",
   "img/memoria-oud.webp"
  ],
  "notes": {
   "saida": [
    "Açafrão"
   ],
   "coracao": [
    "Rosa"
   ],
   "fundo": [
    "Oud"
   ]
  }
 },
 {
  "id": "ex4",
  "slug": "rosa-de-areia",
  "name": "Rosa de Areia",
  "brand": "Casa Modelo",
  "category": "perfumes-arabe",
  "line": "Floral",
  "description": "Rosa de jardim com casca de bergamota e fava de baunilha. Sem talco e sem açúcar.",
  "price": 289,
  "available": false,
  "volumeMl": 80,
  "images": [
   "img/frasco-rosa.webp",
   "img/memoria-rosa.webp"
  ],
  "notes": {
   "saida": [
    "Bergamota"
   ],
   "coracao": [
    "Rosa"
   ],
   "fundo": [
    "Baunilha"
   ]
  }
 },
 {
  "id": "ex5",
  "slug": "atelier-numero-7",
  "name": "Número 7",
  "brand": "Atelier Amostra",
  "category": "perfumes-nicho",
  "line": "Amadeirada",
  "description": "Pimenta-rosa gelada, pó de íris e incenso quase apagado. O mais silencioso da coleção.",
  "price": 1190,
  "available": true,
  "volumeMl": 75,
  "images": [
   "img/frasco-sete.webp",
   "img/memoria-sete.webp"
  ],
  "notes": {
   "saida": [
    "Pimenta-rosa"
   ],
   "coracao": [
    "Íris"
   ],
   "fundo": [
    "Incenso"
   ]
  }
 },
 {
  "id": "ex6",
  "slug": "couro-e-figo",
  "name": "Couro e Figo",
  "brand": "Atelier Amostra",
  "category": "perfumes-nicho",
  "line": "Oriental",
  "description": "Polpa de figo, folha verde e couro gasto de sol. Muda bastante de pele para pele.",
  "price": 820,
  "available": true,
  "offerPrice": 760,
  "volumeMl": 50,
  "images": [
   "img/frasco-figo.webp",
   "img/memoria-figo.webp"
  ],
  "notes": {
   "saida": [
    "Figo"
   ],
   "coracao": [
    "Jasmim"
   ],
   "fundo": [
    "Couro"
   ]
  }
 },
 {
  "id": "ex7",
  "slug": "paleta-essencial",
  "name": "Paleta Essencial",
  "brand": "Studio Demonstração",
  "category": "cosmeticos",
  "line": "Maquiagem",
  "description": "Seis tons terrosos, do areia ao vinho, em pó fino que esfuma com o dedo.",
  "price": 129,
  "available": true,
  "images": [
   "img/produto-paleta.webp"
  ]
 },
 {
  "id": "ex8",
  "slug": "serum-diario",
  "name": "Sérum Diário",
  "brand": "Dermo Exemplo",
  "category": "skin-care",
  "line": "Rosto",
  "description": "Óleo leve de rosto para usar toda manhã, três gotas, antes do protetor.",
  "price": 89,
  "available": true,
  "volumeMl": 30,
  "images": [
   "img/produto-serum.webp"
  ]
 }
]
