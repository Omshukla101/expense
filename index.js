const myForm = document.getElementById('my_form');

myForm.addEventListener('submit', function(event) {
    
    event.preventDefault();
    const inputname = document.getElementById('name').value;
    console.log('Input value:', inputname);

    const inputemail = document.getElementById('email').value;
    console.log('Input value:', inputemail);

    const inputpassword = document.getElementById('password').value;
    console.log('password value:',inputpassword);

    axios.post('/api/form',{
       name:inputname,
       email:inputemail,
       password:inputpassword
    })
.then((res)=>console.log(res))
.catch((err)=>console.log(err));

});