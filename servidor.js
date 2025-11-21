var http = require('http');
var express = require('express');
var colors = require('colors');
var bodyParser = require('body-parser');
var path = require('path'); // Incluindo o módulo 'path'

// --- Início da Configuração do MongoDB ---
var mongodb = require("mongodb");
const MongoClient = mongodb.MongoClient;

// [CORREÇÃO MONGO 1] Removi os espaços em branco da URI
const uri = "mongodb+srv://YanArgolo:Argolo11062006@fullstack.shbm7zj.mongodb.net/?appName=FullStack";

// [CORREÇÃO MONGO 2] Removi 'useNewUrlParser', que está obsoleto
const client = new MongoClient(uri);

// [CORREÇÃO MONGO 3] Definimos as variáveis do DB aqui, mas elas
// só serão preenchidas DEPOIS que a conexão for estabelecida.
let dbo;
let usuarios; // Esta variável será a sua collection 'usuarios' do Mongo
let posts;
let carros; // <--- ADICIONE ESTA LINHA AQUI!
// --- Fim da Configuração do MongoDB ---

var app = express();
app.use(express.static('./public'));
app.use(bodyParser.urlencoded({ extended: false}))
app.use(bodyParser.json())
app.set('view engine', 'ejs')
app.set('views', './views');

// Suas rotas com o array local (isto não foi alterado)
const USUARIOS = [{ email: 'admin@site.com', senha: '123' }]; 

var server = http.createServer(app);

// [CORREÇÃO MONGO 4] Criamos uma função assíncrona para iniciar tudo
async function startServer() {
  try {
    // 1. Tenta conectar ao MongoDB
    await client.connect();
    console.log("Conectado ao MongoDB com sucesso!".cyan);

    // 2. SÓ DEPOIS de conectar, preenchemos as variáveis do banco
    dbo = client.db("exemplo_bd");
    usuarios = dbo.collection("usuarios"); // Agora a variável 'usuarios' está pronta
    posts = dbo.collection("posts");
    carros = dbo.collection("carros");

    // 3. SÓ DEPOIS de conectar, iniciamos o servidor Express
    server.listen(80);
    console.log('Servidor rodando na porta 80...'.rainbow);

  } catch (err) {
    console.error("Falha ao conectar ao MongoDB".red, err);
    process.exit(1); // Encerra a aplicação se o banco falhar
  }
}

// --- Suas Rotas Antigas (intactas) ---

//Inicia na página de projects
app.get('/', function (requisicao, resposta){
    resposta.redirect('../LAB02/project.html');
});

app.get('/cadastra',function (requisicao, resposta){
    resposta.sendFile(path.join(__dirname, 'public', 'Aula08', 'cadastro.html'));
});

app.post('/cadastra', function (requisicao, resposta) {
    const { nomecompleto, email, senha } = requisicao.body;
    USUARIOS.push({ email, senha });
    console.log(`Novo Usuário Cadastrado: ${email}`);
    resposta.render('resposta_cadastro', { 
        status: 'Sucesso no Cadastro!', 
        mensagem: `O usuário ${nomecompleto} foi cadastrado com sucesso. Total de usuários: ${USUARIOS.length}.`
    });
});

app.get('/login',function (requisicao, resposta){
    resposta.sendFile(path.join(__dirname, 'public', 'Aula08', 'login.html'));
});

app.post('/login', function (requisicao, resposta) {
    const { email, senha } = requisicao.body;
    const usuarioEncontrado = USUARIOS.find(user => user.email === email && user.senha === senha);
    
    let status, mensagem;
    if (usuarioEncontrado) {
        status = 'Sucesso no Login!';
        mensagem = `Bem-vindo(a), ${email}!`;
    } else {
        status = 'Falha no Login!';
        mensagem = 'Email ou senha inválidos. Tente novamente.';
    }
    resposta.render('resposta_cadastro', { status, mensagem });
});

app.get("/cadastrar_post", function(req, resp) {
    // [IMPORTANTE] Verifique se este caminho está correto!
    // Se seu cadastrar_post.html não estiver na pasta 'Aula08', ajuste o caminho.
    resp.sendFile(path.join(__dirname, 'public', 'cadastrar_post.html'));});
// --- ROTA PARA EXIBIR O BLOG DINÂMICO ---
app.get("/blog", async function(req, resp) {
    try {
        // Verifica se a collection 'posts' foi inicializada
        if (!posts) {
            console.error("A collection 'posts' não foi inicializada.");
            return resp.status(500).send("Erro interno do servidor.");
        }

        // Busca TODOS os documentos na collection 'posts'
        // .sort({_id: -1}) // Opcional: ordena pelos mais recentes primeiro
        const todosOsPosts = await posts.find({}).sort({_id: -1}).toArray();

        // Renderiza o arquivo 'views/blog.ejs' e passa os dados para ele
        resp.render('blog', { posts: todosOsPosts });

    } catch (err) {
        console.error("Erro ao buscar posts:", err);
        resp.status(500).send("Erro ao carregar os posts do blog.");
    }
});
// --- Suas Novas Rotas do MongoDB (Agora funcionais) ---

// --- ROTA DE CADASTRAR USUÁRIO ---
app.post("/cadastrar_usuario", function(req, resp) {
    // Pega os dados do formulário
    var data = { 
        nome: req.body.nome, 
        login: req.body.login, 
        senha: req.body.senha 
    };

    // Salva na coleção 'usuarios'
    usuarios.insertOne(data, function (err) {
        if (err) {
            console.log(err);
            resp.render('resposta_usuario', {resposta: "Erro ao cadastrar usuário!"});
        } else {
            resp.render('resposta_usuario', {resposta: "Usuário cadastrado com sucesso!"});       
        }
    });
});

// --- ROTA DE LOGIN (Verifica se existe) ---
app.post("/logar_usuario", function(req, resp) {
    // Cria o filtro com login E senha
    var query = { 
        login: req.body.login, 
        senha: req.body.senha 
    };

    // Procura no banco
    usuarios.find(query).toArray(function(err, items) {
        if (err) {
            resp.render('resposta_usuario', {resposta: "Erro interno ao tentar logar!"});
        } else if (items.length == 0) {
            // Se a lista voltou vazia, login ou senha estão errados
            resp.render('resposta_usuario', {resposta: "Login ou Senha incorretos!"});
        } else {
            // Achou o usuário!
            // Dica: aqui você poderia redirecionar para a página de carros
            // Mas por enquanto vamos só mostrar a mensagem de sucesso
            resp.render('resposta_usuario', {resposta: "Login realizado com sucesso! Bem-vindo! "}); 
        }
    });
});
// --- Inicialização ---
app.post("/cadastrar_post", async function(req, resp) {
    // 1. Verifica se a collection 'posts' foi inicializada
    if (!posts) {
        console.error("A collection 'posts' não foi inicializada.");
        return resp.status(500).send("Erro interno do servidor.");
    }

    try {
        // 2. Coleta TODOS os dados do formulário
        const novoPost = { 
            titulo: req.body.titulo, 
            resumo: req.body.resumo,     // <-- Campo adicionado
            conteudo: req.body.conteudo,
            dataCriacao: new Date()    // <-- Nome do campo corrigido
        };

        // 3. Insere o novo post na collection 'posts'
        await posts.insertOne(novoPost);
        
        // 4. Redireciona o usuário de volta para o blog
        resp.redirect('/blog');

    } catch (err) {
        console.error("Erro ao cadastrar post:", err);
        resp.render('resposta_usuario', {resposta: "Erro ao cadastrar o post!"});
    }
});

//cadastrando um usuário
app.post("/cadastrar_usuario", function(req, resp) {
    var data = { db_nome: req.body.nome, db_login: req.body.login, db_senha: req.body.senha };

    usuarios.insertOne(data, function (err) {
      console.log(err)
      if (err) {
        resp.render('resposta_usuario', {resposta: "Erro ao cadastrar usuário!"})
      }else {
        resp.render('resposta_usuario', {resposta: "Usuário cadastrado com sucesso!"})        
      };
    });
   
  });

//logando um usuário
app.post("/logar_usuario", function(req, resp) {
    var data = {db_login: req.body.login, db_senha: req.body.senha };

    usuarios.find(data).toArray(function(err, items) {
      console.log(items);
      if (items.length == 0) {
        resp.render('resposta_usuario', {resposta: "Usuário/senha não encontrado!"})
      }else if (err) {
        resp.render('resposta_usuario', {resposta: "Erro ao logar usuário!"})
      }else {
        resp.render('resposta_usuario', {resposta: "Usuário logado com sucesso!"})        
      };
    });

  });

//atualizando um usuário
app.post("/atualizar_usuario", function(req, resp) {
    var data = { db_login: req.body.login, db_senha: req.body.senha };
    var newData = { $set: {db_senha: req.body.novasenha} };

    usuarios.updateOne(data, newData, function (err, result) {
      console.log(result);
      if (result.modifiedCount == 0) {
        resp.render('resposta_usuario', {resposta: "Usuário/senha não encontrado!"})
      }else if (err) {
        resp.render('resposta_usuario', {resposta: "Erro ao atualizar usuário!"})
      }else {
        resp.render('resposta_usuario', {resposta: "Usuário atualizado com sucesso!"})        
      };
    });
   
  });

//removendo um usuário
app.post("/remover_usuario", function(req, resp) {
    var data = { db_login: req.body.login, db_senha: req.body.senha };
   
    usuarios.deleteOne(data, function (err, result) {
      console.log(result);
      if (result.deletedCount == 0) {
        resp.render('resposta_usuario', {resposta: "Usuário/senha não encontrado!"})
      }else if (err) {
        resp.render('resposta_usuario', {resposta: "Erro ao remover usuário!"})
      }else {
        resp.render('resposta_usuario', {resposta: "Usuário removido com sucesso!"})        
      };
    });

  });

// Rota para abrir a tela de cadastro de usuário
app.get("/pag_cadastro_usuario", function(req, resp) {
    resp.render('form_cadastro_usuario');
});

// Rota para abrir a tela de login
app.get("/pag_login", function(req, resp) {
    resp.render('form_login');
});

//Listar carros
app.get("/listar_carros", async function(req, resp) {
    const listaDeCarros = await carros.find({}).toArray();
    
    // Mudamos de 'adm_carros' para 'listar_carros'
    resp.render('listar_carros', { carros: listaDeCarros });
});

// Rota para mostrar o formulário de cadastro
app.get("/abrir_cadastro", function(req, resp) {
    resp.render('cadastro_carros');
});

app.get("/abrir_gerencia", function(req, resp) {
    resp.render('gerenciar_estoque');
});

//cadastrando um carro
app.post("/cadastrar_carro", function(req, resp) {
    // Na rota /cadastrar_carro
var data = { 
    modelo: req.body.modelo,
    ano: parseInt(req.body.ano),            // <--- CONVERTER PARA NÚMERO
    marca: req.body.marca,
    qtde_disponivel: parseInt(req.body.quantidade) // <--- CONVERTER PARA NÚMERO
};

    carros.insertOne(data, function (err) {
      console.log(err)
      if (err) {
        resp.render('resposta_usuario', {resposta: "Erro ao cadastrar carro!"})
      }else {
        resp.render('resposta_usuario', {resposta: "Carro cadastrado com sucesso!"})        
      };
    });
   
  });


// --- Rota de Remover
app.post("/remover_carro", function(req, resp) {
    
    // 1. Cria o filtro convertendo o ANO para número
    var data = { 
        modelo: req.body.modelo,
        ano: parseInt(req.body.ano), // <--- O segredo está aqui!
        marca: req.body.marca
    };

    // 2. Tenta apagar
    carros.deleteOne(data, function (err, result) {
        console.log(err);
        if (err) {
            resp.render('resposta_usuario', {resposta: "Erro ao remover carro!"});
        }
        else if (result.deletedCount == 0) {
            // Se não achou nada para apagar
            resp.render('resposta_usuario', {resposta: "Carro não encontrado!"});
        }
        else {
            resp.render('resposta_usuario', {resposta: "Carro removido com sucesso!"});       
        }
    });
});

// --- Rota de Atualizar (Separada) ---
// --- Rota de Atualizar (CORRIGIDA COM PARSEINT) ---
app.post("/atualizar_carro", function(req, resp) {
    
    // 1. O Filtro: Converte o ANO para número para bater com o banco
    var filtro = { 
        modelo: req.body.modelo_antigo,
        ano: parseInt(req.body.ano_antigo), // <--- IMPORTANTE: parseInt aqui
        marca: req.body.marca_antiga
    };

    var novosDados = {};

    // 2. Verificações: Se tiver dados novos, converte números também
    if (req.body.marca_nova) { 
        novosDados.marca = req.body.marca_nova; 
    }
    if (req.body.modelo_novo) { 
        novosDados.modelo = req.body.modelo_novo; 
    }
    if (req.body.ano_novo) { 
        novosDados.ano = parseInt(req.body.ano_novo); // <--- parseInt aqui
    }
    if (req.body.nova_quantidade) { 
        novosDados.qtde_disponivel = parseInt(req.body.nova_quantidade); // <--- parseInt aqui
    }

    // 3. Executa a atualização
    carros.updateOne(filtro, { $set: novosDados }, function (err, result) {
        if (err) {
            resp.render('resposta_usuario', {resposta: "Erro técnico ao atualizar!"});
        } else if (result.matchedCount == 0) {
            // Se cair aqui, é porque o filtro não bateu (Verifique se digitou Marca/Modelo/Ano exatos)
            resp.render('resposta_usuario', {resposta: "Carro não encontrado para atualização!"});
        } else {
            resp.render('resposta_usuario', {resposta: "Carro atualizado com sucesso!"});
        }
    });
});

// --- Rota de Vender (Separada e Segura) ---
app.post("/vender_carro", async function(req, resp) {
   // Na rota /vender_carro
    var filtro = { 
        marca: req.body.marca,
        modelo: req.body.modelo,
        ano: parseInt(req.body.ano)  // <--- O Filtro também precisa ser número
    };

    try {
        // Verifica se o carro existe
        const carroEncontrado = await carros.findOne(filtro);

        if (!carroEncontrado) {
            return resp.render('resposta_usuario', {resposta: "Carro não encontrado! Verifique os dados."});
        }

        // Verifica estoque e vende
        if (carroEncontrado.qtde_disponivel > 0) {
            await carros.updateOne(filtro, { $inc: { qtde_disponivel: -1 } });
            resp.render('resposta_usuario', {resposta: "Venda realizada com sucesso!"});
        } else {
            resp.render('resposta_usuario', {resposta: "ESGOTADO! Veículo sem estoque."});
        }

    } catch (err) {
        console.log("ERRO NO TERMINAL:", err); // Isso vai mostrar o erro real no terminal
        resp.render('resposta_usuario', {resposta: "Erro no servidor. Olhe o terminal para detalhes."});
    }
});
startServer();