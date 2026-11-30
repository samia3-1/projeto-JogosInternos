class Partida{
    #id
    #id_modal
    #horario
    #local
    #status
    #pontosA
    #pontosB
    constructor(id, id_modal, horario, local, status, pontosA, pontosB){
        this.#id = id
        this.#id_modal = id_modal
        this.#horario = horario
        this.#local = local
        this.#status = status
        this.#pontosA = pontosA
        this.#pontosB = pontosB
    }

    get id() {
        return this.#id
    }

    set id(num) {
        this.#id = num
    }

    get id_modal() {
        return this.#id_modal
    }

    set id_modal(id) {
        this.#id_modal = id
    }

    get horario() {
        return this.#horario
    }

    set horario(nome) {
        this.#horario = nome
    }

    get local() {
        return this.#local
    }

    set local(nome) {
        this.#local = nome
    }

    get status() {
        return this.#status
    }

    set status(nome) {
        this.#status = nome
    }

    get pontosA() {
        return this.#pontosA
    }

    set pontosA(num) {
        this.#pontosA = num
    }

    get pontosB() {
        return this.#pontosB
    }

    set pontosB(num) {
        this.#pontosB = num
    }
}

module.exports = Partida