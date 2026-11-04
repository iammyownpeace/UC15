function validar() {
    const formulario = document.getElementById("cadastro");

    if (!formulario.reportValidity()) {
        return;
    }

    const titulo = document.getElementById("titulo").value;
    const duracao = document.getElementById("duracao").value;
    const temporada = document.getElementById("temporada").value;
    const diretor = document.getElementById("diretor").value;

    alert(
        "EPISÓDIO CADASTRADO COM SUCESSO!\n" +
        "Título do episódio: " + titulo + "\n" +
        "Duração do episódio: " + duracao + " min\n" +
        "Temporada: " + temporada + "\n" +
        "Diretor: " + diretor
    );

    window.location.href = "index.html";
}
