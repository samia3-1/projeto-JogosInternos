class Inscricao{
    #id
    #esporte
    #nasc
    #id_atleta
    #id_turma
    #id_equipe
    constructor(id, esporte, nasc, id_atleta, id_turma, id_equipe){
        this.#id = id
        this.#esporte = esporte
        this.#nasc = nasc
        this.#id_atleta = id_atleta
        this.#id_turma = id_turma
        this.#id_equipe = id_equipe
    }

    get id() {
        return this.#id
    }

    set id(num) {
        this.#id = num
    }

    get esporte() {
        return this.#esporte
    }

    set esporte(nome) {
        this.#esporte = nome
    }

    get nasc() {
        return this.#nasc
    }

    set nasc(num) {
        this.#nasc = num
    }

    get id_atleta() {
        return this.#id_atleta
    }

    set id_atleta(id) {
        this.#id_atleta = id
    }

    get id_turma() {
        return this.#id_turma
    }

    set id_turma(id) {
        this.#id_turma = id
    }

    get id_equipe() {
        return this.#id_equipe
    }

    set id_equipe(id) {
        this.#id_equipe = id
    }
}

module.exports = Inscricao