function validateForm(){ 
    // console.log(document.getElementById("FIRSTNAME").value); 
    // console.log(document.getElementById("LASTNAME").value);  
    // console.log(document.getElementById("emailId").value);
    // console.log(document.getElementById("password").value); 
    // return false;
    // alert("Form submitted successfully!");

    const userData = {
        FIRSTNAME: document.getElementById("FIRSTNAME").value,
        LASTNAME: document.getElementById("LASTNAME").value,
        emailId: document.getElementById("emailId").value,
        password: document.getElementById("password").value
    };
    console.log(userData);
    return true;
 
}