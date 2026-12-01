const Usuario = require('./usuarioClass.js');

class Treinador extends Usuario {
    #id_usuario;

    constructor(id_usuario, nome = null, email = null, senha = null) {
        super(id_usuario, nome, email, senha);
        this.#id_usuario = id_usuario;
    }

    get id_usuario() {
        return this.#id_usuario;
    }

    set id_usuario(id) {
        this.#id_usuario = id;
        super.id = id;
    }
}

module.exports = Treinador;