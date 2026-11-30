const Usuario = require('./usuarioClass.js')

class Treinador extends Usuario{
    #id_usuario;
    constructor(id_usuario) {
        super();
        this.#id_usuario = id_usuario;
    }

    get id_usuario() {
        return this.#id_usuario
    }

    set id_usuario(id) {
        this.#id_usuario = id
    }
}

module.exports = Treinador