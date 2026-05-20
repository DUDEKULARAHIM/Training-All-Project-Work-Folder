using System;

namespace MediCore.Api.Utilities;

public class PatientErrorMessages
{

    // Validation
    public const string NameRequired             = "Name is required.";
    public const string AddressRequired          = "Address is required.";
    public const string GenderRequired           = "Gender is required.";
    public const string InsuranceIDRequired      = "InsuranceID is required.";
    public const string DOBFutureDate            = "Date of birth cannot be a future date.";

    // UserID
    public const string UserNotFound             = "UserID does not exist.";
    public const string PatientAlreadyRegistered = "A patient record already exists for this UserID.";


    // InsuranceID
    public const string InsuranceNotFound        = "InsuranceID does not exist.";
   public const string InsuranceAlreadyAssigned = "InsuranceID is already assigned to another patient.";

    // Patient
    public const string PatientNotFound          = "Patient does not exist.";
    public const string PatientAlreadyDeleted    = "Patient is already deleted.";
    public const string PatientsNotFound         = "No patients found.";
}





// worked on story MCP-24 patient search and delete

// implemented patient search using from query URL
// we can search patient by patient id, patient name, or insurance id.
// and done by using pagination
// for firstly only 20 records will show. default is 20 records
// and added pages means which page needs to be see the patient details like page 2, or 3 or 5
// and added pagesize for particular page how many records should be show to user like out of 20 records 5 records should user want means we can show only 5 records only to user


// implemented patient delete  
// not hard delete 
// only soft delete 
// the actual data is not deleting in database 
// only updating status into false 
// if status is false means patient is inactive.


// also self tested every functionality.

